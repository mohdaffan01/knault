import type {
  GeneratedNote,
  KnowledgeNode,
  NodeContentResponse,
  NoteStyle,
  SubjectFolder,
} from '@knowledge-vault/shared';
import { callGroqChat } from '../../rag/groqClient.js';
import { callOllamaChat } from '../../rag/ollamaClient.js';

const FALLBACK_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
];
const RETRY_DELAYS_MS = [1500, 3500];
const MAX_SOURCE_CHARS = 55_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function slugifyFilename(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'notes'}.md`;
}

function formatPageRange(node: KnowledgeNode, content: NodeContentResponse): string {
  const range = content.pageRange ?? node.pageRange;
  if (!range) return 'N/A';
  return range.start === range.end
    ? `Page ${range.start}`
    : `Pages ${range.start}–${range.end}`;
}

const STYLE_INSTRUCTIONS: Record<NoteStyle, string> = {
  direct: '',
  short: [
    'STYLE: SHORT REVISION NOTES.',
    '- Keep it concise and crisp (bullet points only where possible).',
    '- Cover core definitions, key terms, rules, and essential takeaways only.',
    '- Skip lengthy explanations; optimize for fast 2-minute revision.',
  ].join('\n'),
  medium: [
    'STYLE: MEDIUM BALANCED NOTES.',
    '- Provide clear structured notes with headings, bullet lists, bold key terms, and key examples.',
    '- Balance readability with completeness — include definitions, comparisons, and important code/SQL or formulas.',
    '- End with a concise `## Quick Revision` section.',
  ].join('\n'),
  detailed: [
    'STYLE: DETAILED EXAM-READY NOTES.',
    '- Be thorough and comprehensive. Do NOT skip any detail from the provided PDF text.',
    '- Preserve EVERY definition, sub-point, comparison table, formula, SQL/code query, advantage, disadvantage, rule, and example.',
    '- Use clear hierarchy (`#`, `##`, `###`), bold key terms, tables, and fenced code blocks.',
    '- End with a `## Quick Revision` checklist.',
  ].join('\n'),
};

function buildDocumentOnlyPrompt(
  folderName: string,
  node: KnowledgeNode,
  content: NodeContentResponse,
  style: NoteStyle,
  customPrompt?: string,
): string {
  const sourceText = content.sectionContent.slice(0, MAX_SOURCE_CHARS);
  const pageLabel = formatPageRange(node, content);

  const sections = [
    'Convert the following PDF content into clean Markdown study notes.',
    '',
    STYLE_INSTRUCTIONS[style],
    '',
    'STRICT DOCUMENT-ONLY RULES:',
    '1. Use ONLY information explicitly present in the provided PDF text below. Do NOT add outside facts or assumptions.',
    '2. Follow the user\'s custom instructions below as long as they remain strictly grounded in the provided PDF text.',
    '3. End with a `## Source Reference` line mentioning the subject, topic, and page range.',
    '4. Output pure Markdown ONLY (do not wrap the entire output in ```markdown fences).',
  ];

  if (customPrompt && customPrompt.trim()) {
    sections.push('', 'USER CUSTOM INSTRUCTION:', customPrompt.trim());
  }

  sections.push(
    '',
    `Subject: ${folderName}`,
    `Topic: ${node.label}`,
    `Source Pages: ${pageLabel}`,
    '',
    'PDF CONTENT:',
    sourceText,
  );

  return sections.join('\n');
}

function stripOuterMarkdownFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

async function generateMarkdownWithGemini(
  prompt: string,
  apiKey: string,
  primaryModel: string,
): Promise<string> {
  const models = Array.from(new Set([primaryModel, ...FALLBACK_MODELS]));
  let lastError = 'Gemini note generation failed.';

  for (const model of models) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      let response: Response;
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(90_000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 8192,
            },
          }),
        });
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (attempt < RETRY_DELAYS_MS.length) {
          await sleep(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        break;
      }

      if (response.ok) {
        let data: {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string; thought?: boolean }> };
          }>;
        };
        try {
          data = (await response.json()) as typeof data;
        } catch (err) {
          lastError = `Invalid JSON body from Gemini (${model}): ${err instanceof Error ? err.message : String(err)}`;
          if (attempt < RETRY_DELAYS_MS.length) {
            await sleep(RETRY_DELAYS_MS[attempt]);
            continue;
          }
          break;
        }
        const parts = data.candidates?.[0]?.content?.parts ?? [];
        const text = parts
          .filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text as string)
          .join('')
          .trim();
        const cleaned = stripOuterMarkdownFence(text).trim();
        if (cleaned) return cleaned;
        lastError = `Gemini (${model}) returned empty notes.`;
        break;
      }

      const errText = await response.text().catch(() => '');
      lastError = `Gemini API error (${response.status}, ${model}): ${errText.slice(0, 180)}`;
      const isTransient =
        response.status === 503 ||
        response.status === 502 ||
        response.status === 429 ||
        response.status === 500;
      if (isTransient && attempt < RETRY_DELAYS_MS.length) {
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }
      if (isTransient || response.status === 404) break;
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

function buildFallbackMarkdown(
  folder: SubjectFolder,
  node: KnowledgeNode,
  content: NodeContentResponse,
): string {
  const pageLabel = formatPageRange(node, content);
  const lines: string[] = [
    `# ${node.label}`,
    '',
    `> **Subject:** ${folder.name}  `,
    `> **Source:** ${node.documentName ?? 'Uploaded PDF'} (${pageLabel})`,
    '',
  ];

  if (node.summary) {
    lines.push('## Overview', '', node.summary, '');
  }

  if (node.keywords.length > 0) {
    lines.push(
      '## Key Terms',
      '',
      node.keywords.map((kw) => `- **${kw}**`).join('\n'),
      '',
    );
  }

  if (content.sectionContent.trim()) {
    lines.push('## Detailed PDF Notes', '', content.sectionContent.trim(), '');
  }

  lines.push('## Source Reference', '', `- Document: \`${node.documentName ?? 'PDF'}\``, `- Pages: ${pageLabel}`);
  return lines.join('\n');
}

export async function generateMarkdownNote(input: {
  folder: SubjectFolder;
  node: KnowledgeNode;
  content: NodeContentResponse;
  style?: NoteStyle;
  customPrompt?: string;
  geminiApiKey?: string;
  geminiModel?: string;
  ollamaBaseUrl?: string;
  provider?: 'gemini' | 'groq' | 'ollama';
}): Promise<{ note: GeneratedNote; aiError?: string }> {
  const {
    folder,
    node,
    content,
    geminiApiKey,
    geminiModel,
    ollamaBaseUrl,
    provider,
  } = input;
  const style: NoteStyle =
    input.style === 'short' ||
    input.style === 'detailed' ||
    input.style === 'direct'
      ? input.style
      : 'medium';
  const customPrompt = input.customPrompt?.trim() || undefined;
  const now = new Date().toISOString();
  let markdown: string;
  let source: 'gemini' | 'document-structured' = 'document-structured';
  let aiError: string | undefined;

  const hasCredential =
    provider === 'ollama' ? Boolean(ollamaBaseUrl) : Boolean(geminiApiKey);

  if (style !== 'direct' && hasCredential && content.sectionContent.trim()) {
    try {
      const prompt = buildDocumentOnlyPrompt(
        folder.name,
        node,
        content,
        style,
        customPrompt,
      );
      if (provider === 'ollama') {
        const res = await callOllamaChat(ollamaBaseUrl!, prompt, {
          model: geminiModel,
          jsonMode: false,
          maxTokens: 8192,
        });
        if (res.status !== 200 || !res.text) {
          throw new Error(res.errorMessage ?? 'Ollama note generation failed.');
        }
        const cleaned = stripOuterMarkdownFence(res.text).trim();
        if (!cleaned) {
          throw new Error('Ollama returned empty notes.');
        }
        markdown = cleaned;
      } else if (provider === 'groq') {
        const res = await callGroqChat(geminiApiKey!, prompt, {
          model: geminiModel,
          jsonMode: false,
          maxTokens: 8192,
        });
        if (res.status !== 200 || !res.text) {
          throw new Error(res.errorMessage ?? 'Groq note generation failed.');
        }
        const cleaned = stripOuterMarkdownFence(res.text).trim();
        if (!cleaned) {
          throw new Error('Groq returned empty notes.');
        }
        markdown = cleaned;
      } else {
        markdown = await generateMarkdownWithGemini(
          prompt,
          geminiApiKey!,
          geminiModel || 'gemini-3.5-flash-lite',
        );
      }
      source = 'gemini';
    } catch (err) {
      aiError = err instanceof Error ? err.message : 'AI note generation failed.';
      markdown = buildFallbackMarkdown(folder, node, content);
    }
  } else {
    markdown = buildFallbackMarkdown(folder, node, content);
  }

  const note: GeneratedNote = {
    id: `md-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    folderId: folder.id,
    folderName: folder.name,
    nodeId: node.id,
    nodeLabel: node.label,
    title: node.label,
    filename: slugifyFilename(node.label),
    markdown,
    style,
    customPrompt,
    pageRange: content.pageRange ?? node.pageRange,
    source,
    createdAt: now,
    updatedAt: now,
  };

  return { note, aiError };
}
