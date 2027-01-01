import type {
  KnowledgeEdge,
  KnowledgeNode,
} from '@knowledge-vault/shared';
import { callGroqChat } from './groqClient.js';
import {
  callOllamaChat,
  DEFAULT_OLLAMA_BASE_URL,
} from './ollamaClient.js';
import { finalizeTree, nodeTypeForLevel, sanitizeId } from './treeUtils.js';
import type { ExtractedPage } from './types.js';

export interface AiTreeNode {
  label: string;
  targetParentId?: string | null;
  summary?: string;
  keywords?: string[];
  pageNumbers?: number[];
  sourceIds?: string[];
  children?: AiTreeNode[];
}

interface Pass1Item {
  id: string;
  label: string;
  summary: string;
  keywords: string[];
  pageNumbers: number[];
  documentId?: string;
  documentName?: string;
  children: Pass1Item[];
}

export interface GeminiHierarchyOptions {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  provider?: 'gemini' | 'groq' | 'ollama';
}

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS: string[] = [
  'gemini-2.5-flash',
];
const MAX_BATCH_CHARS = 45_000;
const GROQ_MAX_BATCH_CHARS = 15_000;
const RETRY_DELAYS_MS = [1000, 2500];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildPageBatches(
  pages: ExtractedPage[],
  maxBatchChars = MAX_BATCH_CHARS,
): ExtractedPage[][] {
  const batches: ExtractedPage[][] = [];
  let current: ExtractedPage[] = [];
  let currentLen = 0;

  for (const page of pages) {
    const pageText = page.text.trim();
    if (!pageText) continue;

    if (current.length > 0 && currentLen + pageText.length > maxBatchChars) {
      batches.push(current);
      current = [];
      currentLen = 0;
    }

    current.push(page);
    currentLen += pageText.length;
  }

  if (current.length > 0) {
    batches.push(current);
  }

  return batches;
}

export function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  // Anchor outer fences and match greedily so inner code fences inside JSON strings stay intact.
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function stripTrailingCommasOutsideStrings(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }

    if (ch === ',') {
      let j = i + 1;
      while (j < input.length && /\s/.test(input[j])) j += 1;
      if (input[j] === '}' || input[j] === ']') {
        continue;
      }
    }

    out += ch;
  }

  return out;
}

export function parseAiJson(raw: string): unknown {
  const body = extractJsonText(raw);
  try {
    return JSON.parse(body);
  } catch {
    return JSON.parse(stripTrailingCommasOutsideStrings(body));
  }
}

function buildPass1Prompt(
  folderName: string,
  documentName: string,
  batchText: string,
): string {
  const isShortExcerpt = batchText.length < 3500;
  return [
    'You are building an EXHAUSTIVE, STRICTLY DOCUMENT-ONLY hierarchical topic tree from the provided document excerpt.',
    '',
    'STRICT RULES:',
    '1. Use ONLY concepts, topics, types, rules, and definitions explicitly present in the provided text. ZERO outside facts.',
    '2. Capture EVERY major topic, subtopic, sub-subtopic, AND specific leaf concept in this excerpt — do NOT skip or collapse distinct concepts (for example, keep DDL, DML, DCL, TCL, DRL as separate leaf nodes; keep 1NF, 2NF, 3NF, BCNF as separate nodes; keep Inner/Left/Right/Full Join as separate nodes).',
    '3. Keep each node label concise and clean (2 to 6 words). Never output SQL code, table rows, or "Figure X" captions as node labels.',
    isShortExcerpt
      ? '4. Scale depth strictly to the actual content size: since this is a short excerpt, use ONLY 1 to 2 top-level topics and 2 to 3 natural levels — do NOT pad or artificially split short notes into many top-level branches.'
      : '4. Build DEEP nesting — 3 to 4 levels inside this excerpt wherever concepts belong under a parent group, with 2 to 9 children per parent.',
    '5. Every node MUST include exact `pageNumbers` from the [PAGE N] markers where it appears (include start and end pages if it spans multiple pages).',
    '6. Every node `summary` must be 2 to 4 clear, detailed sentences strictly grounded in the text (preserve important definitions, rules, advantages, disadvantages, and distinctions).',
    '7. Return ONLY valid JSON matching this schema:',
    '',
    '{',
    '  "children": [',
    '    {',
    '      "label": "Topic title",',
    '      "summary": "Document-only summary preserving key details",',
    '      "keywords": ["term1", "term2"],',
    '      "pageNumbers": [1, 2],',
    '      "children": [',
    '        {',
    '          "label": "Subtopic title",',
    '          "summary": "Document-only summary",',
    '          "keywords": ["term3"],',
    '          "pageNumbers": [2],',
    '          "children": [',
    '            {',
    '              "label": "Specific concept",',
    '              "summary": "Document-only detail",',
    '              "keywords": ["term4"],',
    '              "pageNumbers": [2],',
    '              "children": []',
    '            }',
    '          ]',
    '        }',
    '      ]',
    '    }',
    '  ]',
    '}',
    '',
    `Subject folder: ${folderName}`,
    `Document: ${documentName}`,
    '',
    'DOCUMENT EXCERPT:',
    batchText,
  ].join('\n');
}

function buildPass2ConsolidationPrompt(
  folderName: string,
  totalPages: number,
  outlineJson: string,
): string {
  const isVeryShort = totalPages <= 6;
  const isShort = totalPages <= 15;
  const unitRule = isVeryShort
    ? '1. Top level (`children` directly under the root subject): produce ONLY 1 TO 3 cohesive Units/Modules! Group all related files/topics (for example, multiple MySQL/SQL files) under ONE unified parent branch instead of creating separate top-level branches per file.'
    : isShort
      ? '1. Top level (`children` directly under the root subject): produce BETWEEN 2 AND 5 cohesive Units/Modules. Group related files/topics under unified parent branches instead of one top-level branch per file.'
      : '1. Top level (`children` directly under the root subject): produce BETWEEN 5 AND 10 cohesive Units/Modules. NEVER output more than 10 top-level nodes!';
  const depthRule = isVeryShort
    ? '3. MATCH DEPTH TO CONTENT SIZE — TARGET 2 TO 3 LEVELS DEEP (L1 -> L2 -> L3) for this short material (use L4 only where genuinely needed). Do NOT artificially inflate short notes into a huge tree.'
    : isShort
      ? '3. PRESERVE NATURAL DEPTH — TARGET 3 TO 4 LEVELS DEEP (L1 -> L2 -> L3 -> L4) across each unit.'
      : '3. PRESERVE DEPTH — TARGET 4 TO 5 LEVELS DEEP (L1 -> L2 -> L3 -> L4 -> L5) across every major unit:';

  return [
    `You are a Knowledge Architect organizing ALL extracted topics of "${folderName}" (${totalPages} pages) into ONE cohesive, properly scaled hierarchical tree.`,
    '',
    'CRITICAL STRUCTURAL RULES (MUST FOLLOW STRICTLY):',
    unitRule,
    '2. Under EVERY node at EVERY level: aim for 2 to 9 children (MAXIMUM 10 direct children per parent). If a parent has > 10 items, introduce clean intermediate grouping nodes!',
    depthRule,
    '   - Level 1: Major Unit / Core Area (5–10 total under Subject L0)',
    '   - Level 2: Main Topic / Chapter inside the Unit',
    '   - Level 3: Subtopic inside the Topic',
    '   - Level 4: Specific Concept / Type / Protocol / Rule inside the Subtopic',
    '   - Level 5: Sub-detail / Variant / Phase / Operation where present in the input outline',
    '4. CRITICAL: Do NOT flatten or delete specific leaf concepts by collapsing them into one generic node! Keep every distinct leaf concept from the input outline as its own L3/L4/L5 child node under its proper parent.',
    '5. MERGE true duplicates and near-synonyms across batches (e.g., "Lock-Based Protocols" and "Locked-based Protocols" become ONE node with both IDs in `sourceIds`).',
    '6. Keep units cohesive and ordered chronologically following page numbers (earliest pages first). Avoid spanning unrelated chapters inside the same unit.',
    '7. STRICT DOCUMENT-ONLY COVERAGE: Do NOT invent topics absent from the input outline. Reference EVERY input `id` in `sourceIds` so ZERO topics from the PDF are lost!',
    '8. Every node must include `label` (2–6 words), `summary` (1–3 crisp sentences), `keywords`, `sourceIds`, `pageNumbers`, and recursive `children`.',
    '9. Return ONLY valid JSON matching:',
    '',
    '{',
    '  "children": [',
    '    {',
    '      "label": "Unit title",',
    '      "summary": "Unit overview",',
    '      "keywords": ["k1", "k2"],',
    '      "sourceIds": [],',
    '      "pageNumbers": [1, 20],',
    '      "children": [',
    '        {',
    '          "label": "Topic title",',
    '          "summary": "Topic overview",',
    '          "keywords": ["k3"],',
    '          "sourceIds": ["p1"],',
    '          "pageNumbers": [1, 5],',
    '          "children": [ ... preserve all nested levels down to L4/L5 ... ]',
    '        }',
    '      ]',
    '    }',
    '  ]',
    '}',
    '',
    'PASS-1 EXTRACTED OUTLINE (preserve EVERY `id` and keep all leaf concepts nested at L4/L5):',
    outlineJson,
  ].join('\n');
}

async function callGeminiOnce(
  apiKey: string,
  model: string,
  prompt: string,
  maxOutputTokens: number,
): Promise<{ status: number; nodes?: AiTreeNode[]; errorMessage?: string }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens,
          responseMimeType: 'application/json',
        },
      }),
    });
  } catch (err) {
    return {
      status: 503,
      errorMessage: `Network/timeout error on ${model}: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    return {
      status: response.status,
      errorMessage: `Gemini API error (${response.status}, ${model}): ${errText.slice(0, 220) || response.statusText}`,
    };
  }

  let data: {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };
  try {
    data = (await response.json()) as typeof data;
  } catch (err) {
    return {
      status: 502,
      errorMessage: `Invalid JSON body from Gemini (${model}): ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const rawText = parts
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text as string)
    .join('')
    .trim();
  if (!rawText) {
    return {
      status: 502,
      errorMessage: `Gemini API (${model}) returned an empty response.`,
    };
  }

  try {
    const parsed = parseAiJson(rawText) as
      | { children?: AiTreeNode[] }
      | AiTreeNode[];
    if (Array.isArray(parsed)) return { status: 200, nodes: parsed };
    if (parsed && Array.isArray(parsed.children)) {
      return { status: 200, nodes: parsed.children };
    }
    return { status: 200, nodes: [] };
  } catch (parseErr) {
    return {
      status: 502,
      errorMessage: `Invalid JSON from ${model}: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
    };
  }
}

async function callGeminiWithRetry(
  apiKey: string,
  primaryModel: string,
  prompt: string,
  label: string,
  maxOutputTokens = 8192,
  provider?: 'gemini' | 'groq' | 'ollama',
  baseUrl?: string,
): Promise<AiTreeNode[]> {
  if (provider === 'ollama') {
    console.log(`[Ollama] ${label}...`);
    const res = await callOllamaChat(baseUrl || DEFAULT_OLLAMA_BASE_URL, prompt, {
      model: primaryModel,
      jsonMode: true,
      maxTokens: maxOutputTokens,
    });
    if (res.status !== 200 || !res.text) {
      throw new Error(res.errorMessage ?? 'Ollama request failed.');
    }
    try {
      const parsed = parseAiJson(res.text) as
        | { children?: AiTreeNode[] }
        | AiTreeNode[];
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.children)) return parsed.children;
      return [];
    } catch (parseErr) {
      throw new Error(
        `Invalid JSON from Ollama (${res.modelUsed ?? primaryModel}): ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
      );
    }
  }

  if (provider === 'groq') {
    console.log(`[Groq] ${label}...`);
    const res = await callGroqChat(apiKey, prompt, {
      model: primaryModel,
      jsonMode: true,
      maxTokens: maxOutputTokens,
    });
    if (res.status !== 200 || !res.text) {
      throw new Error(res.errorMessage ?? 'Groq request failed.');
    }
    try {
      const parsed = parseAiJson(res.text) as
        | { children?: AiTreeNode[] }
        | AiTreeNode[];
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.children)) return parsed.children;
      return [];
    } catch (parseErr) {
      throw new Error(
        `Invalid JSON from Groq (${res.modelUsed ?? primaryModel}): ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
      );
    }
  }

  const modelsToTry = Array.from(new Set([primaryModel, ...FALLBACK_MODELS]));
  let lastError = 'Gemini request failed.';

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      const result = await callGeminiOnce(apiKey, model, prompt, maxOutputTokens);
      if (result.status === 200 && result.nodes) {
        if (model !== primaryModel || attempt > 0) {
          console.log(`[Gemini] ${label} succeeded using ${model} (attempt ${attempt + 1})`);
        }
        return result.nodes;
      }

      lastError = result.errorMessage ?? lastError;
      const isTransient =
        result.status === 503 ||
        result.status === 429 ||
        result.status === 500 ||
        result.status === 502;
      const isModelUnavailable = result.status === 404;

      if (isTransient && attempt < RETRY_DELAYS_MS.length) {
        console.warn(
          `[Gemini] ${label} hit ${result.status} on ${model}; retrying in ${RETRY_DELAYS_MS[attempt]}ms...`,
        );
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }

      if (isTransient || isModelUnavailable) {
        console.warn(
          `[Gemini] ${label} switching from ${model} (status ${result.status})...`,
        );
        break;
      }

      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

function normalizePageNumbers(nums: unknown, maxPage: number): number[] {
  if (!Array.isArray(nums)) return [];
  return Array.from(
    new Set(
      nums
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= Math.max(maxPage, 1)),
    ),
  ).sort((a, b) => a - b);
}

export type ScopedExtractedPage = ExtractedPage & { documentId?: string };

function buildPageTextMap(pages: ScopedExtractedPage[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of pages) {
    // Key by documentId:pageNumber so page 1 of a later document never overwrites page 1 of an earlier one.
    if (p.documentId) {
      map.set(`${p.documentId}:${p.pageNumber}`, p.text);
    }
    if (!map.has(String(p.pageNumber))) {
      map.set(String(p.pageNumber), p.text);
    }
  }
  return map;
}

function buildReferences(
  pageNums: number[],
  pageTextByKey: Map<string, string>,
  fallbackText: string,
  documentId?: string,
) {
  return pageNums.slice(0, 8).map((pageNumber) => {
    const rawPage =
      (documentId ? pageTextByKey.get(`${documentId}:${pageNumber}`) : undefined) ??
      pageTextByKey.get(String(pageNumber)) ??
      '';
    const snippet = rawPage
      ? rawPage.replace(/\s+/g, ' ').trim().slice(0, 220)
      : fallbackText.slice(0, 220);
    return { pageNumber, snippet };
  });
}

function toCompactOutline(items: Pass1Item[]): unknown[] {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    pages: item.pageNumbers,
    children: item.children.length > 0 ? toCompactOutline(item.children) : undefined,
  }));
}

/**
 * 2-Pass Gemini Hierarchical Knowledge Tree Architect.
 *
 * Pass 1: Exhaustively extract nested topics/subtopics/concepts per PDF batch.
 * Pass 2: Consolidate & reorganize ALL extracted items into ONE balanced tree:
 *         - 5 to 10 top-level Units (never 40 flat siblings)
 *         - 5 to 10 children per node (grouped cleanly when larger)
 *         - 4 to 5+ levels deep wherever content allows
 *         - Zero duplicates & 100% coverage guarantee of Pass-1 items
 */
export async function buildGeminiHierarchy(
  pages: ExtractedPage[],
  meta: {
    folderId: string;
    folderName: string;
    documentId: string;
    documentName: string;
  },
  options: GeminiHierarchyOptions,
): Promise<{ nodes: KnowledgeNode[]; edges: KnowledgeEdge[]; maxDepth: number }> {
  const model = options.model || DEFAULT_MODEL;
  const maxPage = Math.max(...pages.map((p) => p.pageNumber), 1);
  const pageTextByNumber = buildPageTextMap(pages);
  const maxChars =
    options.provider === 'groq' || options.provider === 'ollama'
      ? GROQ_MAX_BATCH_CHARS
      : MAX_BATCH_CHARS;
  const batches = buildPageBatches(pages, maxChars);

  // --- PASS 1: Extract rich outlines per batch ---
  const pass1ById = new Map<string, Pass1Item>();
  let pass1Counter = 0;

  const registerPass1 = (rawList: AiTreeNode[]): Pass1Item[] => {
    const registered: Pass1Item[] = [];
    for (const raw of rawList) {
      const label = typeof raw?.label === 'string' ? raw.label.trim() : '';
      if (!label) continue;
      pass1Counter += 1;
      const id = `p${pass1Counter}`;
      const children = Array.isArray(raw.children) ? registerPass1(raw.children) : [];
      const pageSet = new Set<number>(normalizePageNumbers(raw.pageNumbers, maxPage));
      for (const child of children) {
        for (const pn of child.pageNumbers) pageSet.add(pn);
      }

      const item: Pass1Item = {
        id,
        label,
        summary:
          typeof raw.summary === 'string' && raw.summary.trim()
            ? raw.summary.trim()
            : `Extracted from ${meta.documentName}.`,
        keywords: Array.isArray(raw.keywords)
          ? raw.keywords
              .filter((k) => typeof k === 'string' && k.trim())
              .map((k) => k.trim())
              .slice(0, 6)
          : [],
        pageNumbers: Array.from(pageSet).sort((a, b) => a - b),
        children,
      };
      pass1ById.set(id, item);
      registered.push(item);
    }
    return registered;
  };

  const pass1Roots: Pass1Item[] = [];
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const batchLabel = `Pass1 Batch ${i + 1}/${batches.length} (${meta.documentName})`;
    const batchText = batch
      .map((page) => `[PAGE ${page.pageNumber}]\n${page.text.trim()}`)
      .join('\n\n');
    const tag =
      options.provider === 'groq'
        ? 'Groq'
        : options.provider === 'ollama'
          ? 'Ollama'
          : 'Gemini';
    console.log(`[${tag}] Extracting ${batchLabel}...`);
    const prompt = buildPass1Prompt(meta.folderName, meta.documentName, batchText);
    const rawNodes = await callGeminiWithRetry(
      options.apiKey,
      model,
      prompt,
      batchLabel,
      options.provider === 'groq' || options.provider === 'ollama' ? 3500 : 8192,
      options.provider,
      options.baseUrl,
    );
    pass1Roots.push(...registerPass1(rawNodes));
    if (options.provider === 'groq' && i < batches.length - 1) {
      await sleep(2500);
    }
  }

  return consolidatePass1Tree(pass1Roots, pass1ById, pages, meta, options);
}

/**
 * Runs Pass 2 (Global Architect Consolidation) over an already-extracted Pass-1
 * outline. Also exported so existing stored graphs can be consolidated into a
 * clean 5–10 branch, 4–5 level tree WITHOUT repeating Pass 1!
 */
export async function consolidateExistingOutline(
  existingNodes: KnowledgeNode[],
  pages: ScopedExtractedPage[],
  meta: {
    folderId: string;
    folderName: string;
    documentId: string;
    documentName: string;
  },
  options: GeminiHierarchyOptions,
): Promise<{ nodes: KnowledgeNode[]; edges: KnowledgeEdge[]; maxDepth: number }> {
  const childrenMap = new Map<string | null, KnowledgeNode[]>();
  const knownIds = new Set(existingNodes.map((n) => n.id));
  for (const node of existingNodes) {
    if (node.level === 0) continue; // skip subject root
    const parentKey =
      node.parentNodeId &&
      knownIds.has(node.parentNodeId) &&
      existingNodes.find((n) => n.id === node.parentNodeId)?.level !== 0
        ? node.parentNodeId
        : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(node);
    childrenMap.set(parentKey, list);
  }

  const pass1ById = new Map<string, Pass1Item>();
  let counter = 0;

  const convert = (node: KnowledgeNode): Pass1Item => {
    counter += 1;
    const id = `p${counter}`;
    const kids = (childrenMap.get(node.id) ?? []).map(convert);
    const pageSet = new Set<number>(node.references.map((r) => r.pageNumber));
    for (const child of kids) {
      for (const pn of child.pageNumbers) pageSet.add(pn);
    }
    const item: Pass1Item = {
      id,
      label: node.label,
      summary: node.summary,
      keywords: node.keywords,
      pageNumbers: Array.from(pageSet).filter((n) => n > 0).sort((a, b) => a - b),
      documentId: node.documentId,
      documentName: node.documentName,
      children: kids,
    };
    pass1ById.set(id, item);
    return item;
  };

  const pass1Roots = (childrenMap.get(null) ?? []).map(convert);
  return consolidatePass1Tree(pass1Roots, pass1ById, pages, meta, options);
}

async function consolidatePass1Tree(
  pass1Roots: Pass1Item[],
  pass1ById: Map<string, Pass1Item>,
  pages: ScopedExtractedPage[],
  meta: {
    folderId: string;
    folderName: string;
    documentId: string;
    documentName: string;
  },
  options: GeminiHierarchyOptions,
): Promise<{ nodes: KnowledgeNode[]; edges: KnowledgeEdge[]; maxDepth: number }> {
  const model = options.model || DEFAULT_MODEL;
  const maxPage = Math.max(...pages.map((p) => p.pageNumber), 1);
  const pageTextByNumber = buildPageTextMap(pages);

  const rootId = `subject_${sanitizeId(meta.folderId) || meta.folderId}`;
  const rootNode: KnowledgeNode = {
    id: rootId,
    parentNodeId: null,
    label: meta.folderName,
    type: 'subject',
    level: 0,
    summary: `Complete knowledge tree extracted strictly from "${meta.documentName}" inside "${meta.folderName}".`,
    keywords: [],
    references: [],
  };

  // --- PASS 2: Global Architect Consolidation ---
  const outlineJson = JSON.stringify(toCompactOutline(pass1Roots));
  console.log(
    `[Gemini] Pass2 Consolidating ${pass1ById.size} outline items into 5-10 units & 4-5 levels...`,
  );

  let consolidated: AiTreeNode[];
  try {
    consolidated = await callGeminiWithRetry(
      options.apiKey,
      model,
      buildPass2ConsolidationPrompt(meta.folderName, maxPage, outlineJson),
      `Pass2 Consolidation (${meta.documentName})`,
      options.provider === 'groq' || options.provider === 'ollama' ? 4096 : 16384,
      options.provider,
      options.baseUrl,
    );
  } catch (err) {
    console.warn(
      `[Gemini] Pass2 failed (${err instanceof Error ? err.message : String(err)}); preserving Pass1 tree with grouping fallback.`,
    );
    // Preserve Pass-1 items directly so zero extraction work is lost
    const toAiNode = (item: Pass1Item): AiTreeNode => ({
      label: item.label,
      summary: item.summary,
      keywords: item.keywords,
      pageNumbers: item.pageNumbers,
      sourceIds: [item.id],
      children: item.children.map(toAiNode),
    });
    consolidated = pass1Roots.map(toAiNode);
  }

  // --- Flatten consolidated tree & track Pass-1 coverage ---
  const nodes: KnowledgeNode[] = [rootNode];
  const edges: KnowledgeEdge[] = [];
  const coveredPass1Ids = new Set<string>();
  let nodeCounter = 0;

  const flatten = (items: AiTreeNode[], parentId: string, level: number): void => {
    for (const raw of items) {
      const label = typeof raw?.label === 'string' ? raw.label.trim() : '';
      if (!label) continue;

      nodeCounter += 1;
      const nodeId = `${meta.documentId}_ai_${nodeCounter}_${sanitizeId(label) || 'node'}`;

      const pageSet = new Set<number>(normalizePageNumbers(raw.pageNumbers, maxPage));
      const keywordSet = new Set<string>(
        Array.isArray(raw.keywords)
          ? raw.keywords.filter((k) => typeof k === 'string' && k.trim()).map((k) => k.trim())
          : [],
      );
      const summaryParts: string[] = [];
      if (typeof raw.summary === 'string' && raw.summary.trim()) {
        summaryParts.push(raw.summary.trim());
      }

      const sourceDocIds = new Set<string>();
      const sourceDocNames = new Map<string, string>();
      if (Array.isArray(raw.sourceIds)) {
        for (const sid of raw.sourceIds) {
          const src = pass1ById.get(String(sid));
          if (!src) continue;
          coveredPass1Ids.add(src.id);
          if (src.documentId) {
            sourceDocIds.add(src.documentId);
            if (src.documentName) {
              sourceDocNames.set(src.documentId, src.documentName);
            }
          }
          for (const pn of src.pageNumbers) pageSet.add(pn);
          for (const kw of src.keywords) keywordSet.add(kw);
          if (summaryParts.length === 0 && src.summary) {
            summaryParts.push(src.summary);
          }
        }
      }

      const resolvedDocId =
        sourceDocIds.size === 1
          ? Array.from(sourceDocIds)[0]
          : meta.documentId;
      const resolvedDocName =
        sourceDocIds.size === 1
          ? (sourceDocNames.get(resolvedDocId) ?? meta.documentName)
          : meta.documentName;

      const pageNumbers = Array.from(pageSet).sort((a, b) => a - b);
      const summary =
        summaryParts[0] || `Section extracted from ${resolvedDocName}.`;

      nodes.push({
        id: nodeId,
        parentNodeId: parentId,
        documentId: resolvedDocId,
        documentName: resolvedDocName,
        label,
        type: nodeTypeForLevel(level),
        level,
        summary,
        keywords: Array.from(keywordSet).slice(0, 8),
        references: buildReferences(
          pageNumbers,
          pageTextByNumber,
          summary,
          resolvedDocId,
        ),
        pageRange:
          pageNumbers.length > 0
            ? { start: pageNumbers[0], end: pageNumbers[pageNumbers.length - 1] }
            : undefined,
      });

      edges.push({
        id: `edge_${parentId}__${nodeId}`,
        source: parentId,
        target: nodeId,
        relation: 'contains',
      });

      if (Array.isArray(raw.children) && raw.children.length > 0) {
        flatten(raw.children, nodeId, level + 1);
      }
    }
  };

  flatten(consolidated, rootId, 1);

  // Guarantee 100% Pass-1 coverage: attach any missed Pass-1 leaf/root under closest page-overlapping branch
  const missedPass1 = Array.from(pass1ById.values()).filter(
    (item) => !coveredPass1Ids.has(item.id) && item.children.length === 0,
  );
  if (missedPass1.length > 0) {
    console.log(`[Gemini] Re-attaching ${missedPass1.length} uncovered Pass-1 item(s) for 100% coverage.`);
    const candidateParents = nodes.filter((n) => n.level >= 2 && n.level <= 4);
    const pool = candidateParents.length > 0 ? candidateParents : nodes.filter((n) => n.level >= 1);
    for (const item of missedPass1) {
      const targetPage = item.pageNumbers[0] ?? 1;
      let bestParent = pool[0] ?? rootNode;
      let bestScore = Infinity;

      for (const candidate of pool) {
        if (!candidate.pageRange) continue;
        const { start, end } = candidate.pageRange;
        const dist =
          targetPage >= start && targetPage <= end
            ? (end - start) * 0.01 // prefer tightest enclosing branch
            : Math.min(Math.abs(targetPage - start), Math.abs(targetPage - end)) + 10;
        if (dist < bestScore) {
          bestScore = dist;
          bestParent = candidate;
        }
      }

      nodeCounter += 1;
      const docId = item.documentId ?? meta.documentId;
      const docName = item.documentName ?? meta.documentName;
      const nodeId = `${docId}_ai_cov_${nodeCounter}_${sanitizeId(item.label) || 'node'}`;
      nodes.push({
        id: nodeId,
        parentNodeId: bestParent.id,
        documentId: docId,
        documentName: docName,
        label: item.label,
        type: nodeTypeForLevel(bestParent.level + 1),
        level: bestParent.level + 1,
        summary: item.summary,
        keywords: item.keywords,
        references: buildReferences(
          item.pageNumbers,
          pageTextByNumber,
          item.summary,
          item.documentId ?? meta.documentId,
        ),
        pageRange:
          item.pageNumbers.length > 0
            ? {
                start: item.pageNumbers[0],
                end: item.pageNumbers[item.pageNumbers.length - 1],
              }
            : undefined,
      });
    }
  }

  // Finalize: recompute levels, types, bottom-up pageRanges, reading order,
  // and safety-group any parent that still ended up with > 10 direct children.
  return finalizeTree(nodes, edges, { maxChildrenFallback: 10 });
}

function buildIncrementalPlacementPrompt(
  folderName: string,
  existingL1: { id: string; label: string; summary: string }[],
  newOutlineJson: string,
): string {
  const existingList = existingL1
    .map((n) => `- id: "${n.id}" | label: "${n.label}" | summary: "${n.summary.slice(0, 140)}"`)
    .join('\n');

  return [
    `You are a Knowledge Architect integrating NEWLY UPLOADED study notes into an EXISTING "${folderName}" knowledge graph.`,
    '',
    'EXISTING LEVEL-1 BRANCHES (DO NOT modify or recreate these; you may attach new topics under ONE of them):',
    existingList,
    '',
    'STRICT INTEGRATION RULES:',
    '1. Return EXACTLY ONE top-level object inside `"children"` — NEVER scatter multiple Level-1 branches onto the root!',
    '2. Decide whether ALL new topics belong inside ONE existing Level-1 branch above OR form ONE new Level-1 section:',
    '   - If they clearly belong inside an existing Level-1 branch (for example, MySQL/SQL notes belong inside "Structured Query Language (SQL)"), set `"targetParentId"` to that exact existing branch `id` and place all new topics inside its `"children"` (as Level-2+ subtopics).',
    '   - Otherwise (if it is a distinct module/tool), set `"targetParentId": null`, give the single wrapper object a concise `"label"` (e.g. "MySQL" or the core subject of the new batch), and place ALL new topics inside its `"children"` (as Level-2+ subtopics).',
    '3. Consolidate and merge duplicates across the new files cleanly. Scale depth naturally to the new content size (2–3 levels for short notes, 3–4 for larger content).',
    '4. STRICT DOCUMENT-ONLY COVERAGE: Reference EVERY input `id` from NEW_BATCH_OUTLINE in `sourceIds` so ZERO topics are lost.',
    '5. Return ONLY valid JSON matching:',
    '',
    '{',
    '  "children": [',
    '    {',
    '      "targetParentId": "<existing L1 id or null>",',
    '      "label": "Single parent branch label",',
    '      "summary": "Brief overview of this new material",',
    '      "keywords": ["k1", "k2"],',
    '      "sourceIds": [],',
    '      "pageNumbers": [1],',
    '      "children": [ ...all consolidated new topics & subtopics... ]',
    '    }',
    '  ]',
    '}',
    '',
    'NEW_BATCH_OUTLINE (preserve EVERY `id` inside `children`):',
    newOutlineJson,
  ].join('\n');
}

/**
 * Incrementally integrates newly uploaded document node(s) into an existing
 * folder graph WITHOUT altering existing nodes or their IDs (preserving sticky
 * notes and marked progress). All new topics are either attached under one
 * matching existing Level-1 branch or grouped under ONE new Level-1 branch.
 */
export async function mergeNewBatchIntoExistingGraph(
  existingNodes: KnowledgeNode[],
  existingEdges: KnowledgeEdge[],
  newBatchNodes: KnowledgeNode[],
  newBatchPages: ScopedExtractedPage[],
  meta: {
    folderId: string;
    folderName: string;
    documentId: string;
    documentName: string;
  },
  options?: GeminiHierarchyOptions,
): Promise<{ nodes: KnowledgeNode[]; edges: KnowledgeEdge[]; maxDepth: number }> {
  const rootNode = existingNodes.find((n) => n.level === 0);
  const rootId =
    rootNode?.id ?? `subject_${sanitizeId(meta.folderId) || meta.folderId}`;
  const existingL1 = existingNodes
    .filter((n) => n.level === 1)
    .map((n) => ({ id: n.id, label: n.label, summary: n.summary }));
  const existingL1Ids = new Set(existingL1.map((n) => n.id));
  const existingNodeIds = new Set(existingNodes.map((n) => n.id));

  // Build Pass1Items from newBatchNodes only (skipping level 0)
  const childrenMap = new Map<string | null, KnowledgeNode[]>();
  const batchKnownIds = new Set(newBatchNodes.map((n) => n.id));
  for (const node of newBatchNodes) {
    if (node.level === 0) continue;
    const parentKey =
      node.parentNodeId &&
      batchKnownIds.has(node.parentNodeId) &&
      newBatchNodes.find((n) => n.id === node.parentNodeId)?.level !== 0
        ? node.parentNodeId
        : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(node);
    childrenMap.set(parentKey, list);
  }

  const pass1ById = new Map<string, Pass1Item>();
  let counter = 0;
  const convert = (node: KnowledgeNode): Pass1Item => {
    counter += 1;
    const id = `n${counter}`;
    const kids = (childrenMap.get(node.id) ?? []).map(convert);
    const pageSet = new Set<number>(node.references.map((r) => r.pageNumber));
    for (const child of kids) {
      for (const pn of child.pageNumbers) pageSet.add(pn);
    }
    const item: Pass1Item = {
      id,
      label: node.label,
      summary: node.summary,
      keywords: node.keywords,
      pageNumbers: Array.from(pageSet).filter((n) => n > 0).sort((a, b) => a - b),
      documentId: node.documentId,
      documentName: node.documentName,
      children: kids,
    };
    pass1ById.set(id, item);
    return item;
  };

  const batchRoots = (childrenMap.get(null) ?? []).map(convert);
  if (batchRoots.length === 0) {
    return finalizeTree(existingNodes, existingEdges, { maxChildrenFallback: 10 });
  }

  const maxPage = Math.max(...newBatchPages.map((p) => p.pageNumber), 1);
  const pageTextByNumber = buildPageTextMap(newBatchPages);

  const fallbackLabel =
    meta.documentName.replace(/\.[^.]+$/, '').trim() || 'Added Notes';
  const toAiNode = (item: Pass1Item): AiTreeNode => ({
    label: item.label,
    summary: item.summary,
    keywords: item.keywords,
    pageNumbers: item.pageNumbers,
    sourceIds: [item.id],
    children: item.children.map(toAiNode),
  });

  let wrapper: AiTreeNode = {
    targetParentId: null,
    label: fallbackLabel,
    summary: `Notes added from ${meta.documentName}.`,
    keywords: [],
    sourceIds: [],
    pageNumbers: [1],
    children: batchRoots.map(toAiNode),
  };

  const hasProvider =
    options?.provider === 'ollama'
      ? Boolean(options.baseUrl)
      : Boolean(options?.apiKey);
  if (hasProvider && options && existingL1.length > 0) {
    try {
      const outlineJson = JSON.stringify(toCompactOutline(batchRoots));
      const aiResult = await callGeminiWithRetry(
        options.apiKey,
        options.model || DEFAULT_MODEL,
        buildIncrementalPlacementPrompt(meta.folderName, existingL1, outlineJson),
        `Incremental Merge (${meta.folderName})`,
        12288,
        options.provider,
        options.baseUrl,
      );
      if (aiResult.length === 1) {
        wrapper = aiResult[0];
      } else if (aiResult.length > 1) {
        wrapper = {
          targetParentId: null,
          label: fallbackLabel,
          summary: `Grouped notes added to ${meta.folderName}.`,
          keywords: [],
          sourceIds: [],
          pageNumbers: [1],
          children: aiResult,
        };
      }
    } catch (err) {
      console.warn(
        `[Gemini] Incremental merge failed (${err instanceof Error ? err.message : String(err)}); grouping under "${fallbackLabel}".`,
      );
    }
  }

  const nodes: KnowledgeNode[] = [...existingNodes];
  const edges: KnowledgeEdge[] = [...existingEdges];
  const coveredIds = new Set<string>();
  let nodeCounter = 0;

  const nextUniqueId = (docId: string, label: string): string => {
    let candidate = '';
    do {
      nodeCounter += 1;
      candidate = `${docId}_inc_${nodeCounter}_${sanitizeId(label) || 'node'}`;
    } while (existingNodeIds.has(candidate));
    existingNodeIds.add(candidate);
    return candidate;
  };

  const flattenNew = (
    items: AiTreeNode[],
    parentId: string,
    level: number,
  ): void => {
    for (const raw of items) {
      const label = typeof raw?.label === 'string' ? raw.label.trim() : '';
      if (!label) continue;

      const pageSet = new Set<number>(normalizePageNumbers(raw.pageNumbers, maxPage));
      const keywordSet = new Set<string>(
        Array.isArray(raw.keywords)
          ? raw.keywords.filter((k) => typeof k === 'string' && k.trim()).map((k) => k.trim())
          : [],
      );
      const summaryParts: string[] = [];
      if (typeof raw.summary === 'string' && raw.summary.trim()) {
        summaryParts.push(raw.summary.trim());
      }

      const sourceDocIds = new Set<string>();
      const sourceDocNames = new Map<string, string>();
      if (Array.isArray(raw.sourceIds)) {
        for (const sid of raw.sourceIds) {
          const src = pass1ById.get(String(sid));
          if (!src) continue;
          coveredIds.add(src.id);
          if (src.documentId) {
            sourceDocIds.add(src.documentId);
            if (src.documentName) {
              sourceDocNames.set(src.documentId, src.documentName);
            }
          }
          for (const pn of src.pageNumbers) pageSet.add(pn);
          for (const kw of src.keywords) keywordSet.add(kw);
          if (summaryParts.length === 0 && src.summary) {
            summaryParts.push(src.summary);
          }
        }
      }

      const resolvedDocId =
        sourceDocIds.size === 1 ? Array.from(sourceDocIds)[0] : meta.documentId;
      const resolvedDocName =
        sourceDocIds.size === 1
          ? (sourceDocNames.get(resolvedDocId) ?? meta.documentName)
          : meta.documentName;

      const nodeId = nextUniqueId(resolvedDocId, label);
      const pageNumbers = Array.from(pageSet).sort((a, b) => a - b);
      const summary =
        summaryParts[0] || `Section extracted from ${resolvedDocName}.`;

      nodes.push({
        id: nodeId,
        parentNodeId: parentId,
        documentId: resolvedDocId,
        documentName: resolvedDocName,
        label,
        type: nodeTypeForLevel(level),
        level,
        summary,
        keywords: Array.from(keywordSet).slice(0, 8),
        references: buildReferences(
          pageNumbers,
          pageTextByNumber,
          summary,
          resolvedDocId,
        ),
        pageRange:
          pageNumbers.length > 0
            ? { start: pageNumbers[0], end: pageNumbers[pageNumbers.length - 1] }
            : undefined,
      });

      edges.push({
        id: `edge_${parentId}__${nodeId}`,
        source: parentId,
        target: nodeId,
        relation: 'contains',
      });

      if (Array.isArray(raw.children) && raw.children.length > 0) {
        flattenNew(raw.children, nodeId, level + 1);
      }
    }
  };

  const matchedExistingId =
    wrapper.targetParentId && existingL1Ids.has(wrapper.targetParentId)
      ? wrapper.targetParentId
      : null;

  if (Array.isArray(wrapper.sourceIds)) {
    for (const sid of wrapper.sourceIds) {
      if (pass1ById.has(sid)) {
        coveredIds.add(sid);
      }
    }
  }

  let anchorParentId: string;
  if (matchedExistingId) {
    anchorParentId = matchedExistingId;
    flattenNew(wrapper.children ?? [], matchedExistingId, 2);
  } else {
    const newL1Label = wrapper.label?.trim() || fallbackLabel;
    const newL1Id = nextUniqueId(meta.documentId, newL1Label);
    const l1Pages = normalizePageNumbers(wrapper.pageNumbers, maxPage);
    const l1Summary =
      wrapper.summary?.trim() || `Added topics for ${newL1Label}.`;

    nodes.push({
      id: newL1Id,
      parentNodeId: rootId,
      documentId: meta.documentId,
      documentName: meta.documentName,
      label: newL1Label,
      type: nodeTypeForLevel(1),
      level: 1,
      summary: l1Summary,
      keywords: Array.isArray(wrapper.keywords)
        ? wrapper.keywords
            .filter((k): k is string => typeof k === 'string' && Boolean(k.trim()))
            .slice(0, 8)
        : [],
      references: buildReferences(
        l1Pages,
        pageTextByNumber,
        l1Summary,
        meta.documentId,
      ),
      pageRange:
        l1Pages.length > 0
          ? { start: l1Pages[0], end: l1Pages[l1Pages.length - 1] }
          : undefined,
    });
    edges.push({
      id: `edge_${rootId}__${newL1Id}`,
      source: rootId,
      target: newL1Id,
      relation: 'contains',
    });

    anchorParentId = newL1Id;
    flattenNew(wrapper.children ?? [], newL1Id, 2);
  }

  // Guarantee 100% coverage of any missed new-batch items under anchorParentId
  const missed = Array.from(pass1ById.values()).filter(
    (item) => !coveredIds.has(item.id) && item.children.length === 0,
  );
  for (const item of missed) {
    const docId = item.documentId ?? meta.documentId;
    const docName = item.documentName ?? meta.documentName;
    const nodeId = nextUniqueId(docId, item.label);
    nodes.push({
      id: nodeId,
      parentNodeId: anchorParentId,
      documentId: docId,
      documentName: docName,
      label: item.label,
      type: nodeTypeForLevel(2),
      level: 2,
      summary: item.summary,
      keywords: item.keywords,
      references: buildReferences(
        item.pageNumbers,
        pageTextByNumber,
        item.summary,
        docId,
      ),
      pageRange:
        item.pageNumbers.length > 0
          ? {
              start: item.pageNumbers[0],
              end: item.pageNumbers[item.pageNumbers.length - 1],
            }
          : undefined,
    });
    edges.push({
      id: `edge_${anchorParentId}__${nodeId}`,
      source: anchorParentId,
      target: nodeId,
      relation: 'contains',
    });
  }

  return finalizeTree(nodes, edges, { maxChildrenFallback: 10 });
}
