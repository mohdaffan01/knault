import type {
  KnowledgeEdge,
  KnowledgeNode,
  KnowledgeNodeType,
} from '@knowledge-vault/shared';
import { finalizeTree } from './treeUtils.js';
import type { ExtractedLine, ExtractedPage } from './types.js';

interface HeadingClassification {
  level: number;
  type: KnowledgeNodeType;
  label: string;
}

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'on', 'and', 'a', 'an', 'to', 'for', 'with',
  'by', 'as', 'from', 'that', 'this', 'it', 'are', 'be', 'or', 'was', 'were',
  'will', 'can', 'has', 'have', 'had', 'not', 'but', 'if', 'then', 'than',
  'which', 'their', 'they', 'into', 'also', 'such', 'used', 'using', 'each',
  'when', 'where', 'what', 'more', 'most', 'only', 'some', 'very', 'been',
]);

const NOISE_LABELS = new Set([
  'example', 'examples', 'output', 'input', 'note', 'notes', 'syntax',
  'solution', 'explanation', 'answer', 'answers', 'query', 'queries',
  'table', 'tables', 'figure', 'diagram', 'step', 'steps', 'case',
  'result', 'results', 'proof', 'question', 'questions', 'practice',
  'exercise', 'exercises', 'summary', 'conclusion', 'overview',
  'advantages', 'disadvantages', 'advantage', 'disadvantage',
  'pros', 'cons', 'key features', 'features', 'applications',
  'difference', 'differences', 'comparison', 'types', 'type',
  'problem', 'algorithm', 'pseudocode', 'code', 'implementation',
]);

const SQL_OR_CODE_PATTERN =
  /^(select|insert|update|delete|create|alter|drop|truncate|grant|revoke|commit|rollback|savepoint|from|where|group\s+by|order\s+by|having|join|inner\s+join|left\s+join|right\s+join|union|values|set|into|begin|end|declare|return|if|else|while|for|print|console\.|import|export|function|class|def|public|private)\b|\b(sum|count|avg|min|max)\s*\(/i;

const FIGURE_OR_TABLE_CAPTION = /^(figure|fig\.?|table)\b|\btable$/i;
const UNIT_PATTERN = /^(unit|module|chapter|part)\s+([ivxlcdm]+|\d+)\b[:\-\s]*(.*)$/i;
const MULTI_NUM_PATTERN = /^(\d+(?:\.\d+)+)\s+([A-Za-z][A-Za-z0-9\s\-/&(),']{1,85})$/;
const DOT_TOPIC_PATTERN = /^(\d{1,2})\.\s+([A-Za-z][A-Za-z0-9\s\-/&(),']{2,80})$/;
const PAREN_SUBITEM_PATTERN = /^(\d{1,2})\)\s+([A-Za-z][A-Za-z0-9\s\-/&(),']{2,75})$/;
const COLON_HEADING_PATTERN = /^([A-Z][A-Za-z0-9\s\-/&()]{2,52}):$/;
const VIDEO_PLAYER_NOISE = /\b\d+\s+seconds?\s+of\s+\d+\s+seconds?\b|volume\s+\d+%/i;
const COMPLEXITY_PATTERN = /O\s*\([^)]+\)/i;
const BULLET_PREFIX = /^[\uE000-\uF8FF•◦▪▫\-–—*➤►▶]+\s*/;

function computeMedianFontSize(pages: ExtractedPage[]): number {
  const sizes: number[] = [];
  for (const page of pages) {
    for (const line of page.lines) {
      if (line.text.length >= 18) {
        sizes.push(line.fontSize);
      }
    }
  }
  if (sizes.length === 0) return 10;
  sizes.sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)];
}

function isNoiseLine(rawText: string): boolean {
  const text = rawText.trim();
  if (text.length < 3 || text.length > 90) return true;
  if (BULLET_PREFIX.test(text)) return true;
  if (VIDEO_PLAYER_NOISE.test(text)) return true;
  if (COMPLEXITY_PATTERN.test(text)) return true;
  if (FIGURE_OR_TABLE_CAPTION.test(text)) return true;
  if (/^\d+(\.\d+)?$/.test(text)) return true; // standalone numbers / page numbers
  if (/[;={}*<>|[\]_]/.test(text)) return true; // SQL/code punctuation & column names (ROLL_NO, COURSE_ID)
  if (SQL_OR_CODE_PATTERN.test(text)) return true;

  // Reject inline-colon prose lines (only allow trailing ":" or explicit UNIT/MODULE/CHAPTER headers)
  if (text.includes(':') && !text.endsWith(':') && !UNIT_PATTERN.test(text)) return true;

  // Reject ALL-CAPS table headers like "NAME ADDRESS PHONE AGE"
  const tokens = text.split(/\s+/);
  const allCapsTokens = tokens.filter((t) => /^[A-Z0-9]{2,}$/.test(t)).length;
  if (tokens.length >= 2 && allCapsTokens / tokens.length >= 0.75) return true;

  // Reject table rows containing multiple dashes or repeated short alphanumeric codes (e.g. "PR1 – PR1 PS1 PS1 –")
  const dashCount = (text.match(/[–—-]/g) ?? []).length;
  if (dashCount >= 2 && tokens.length <= 8) return true;

  const codeLikeTokens = tokens.filter((t) => /^[A-Z]{1,4}\d+$/i.test(t)).length;
  if (codeLikeTokens >= 2) return true;

  // Reject lines dominated by digits or symbols
  const alphaCount = (text.match(/[A-Za-z]/g) ?? []).length;
  if (alphaCount < text.length * 0.55) return true;

  // Reject full prose sentences & generic example headings
  if (text.endsWith('.') && tokens.length > 7) return true;
  if (tokens.length > 10) return true;
  if (/^example\b/i.test(text)) return true;

  // Reject generic boilerplate labels ("Example", "Example 1", "Output", "Note")
  const normalized = text.toLowerCase().replace(/[:.]+$/g, '').replace(/\s+\d+$/, '').trim();
  if (NOISE_LABELS.has(normalized)) return true;

  return false;
}

function isCleanTitleCase(text: string): boolean {
  const words = text.split(/\s+/);
  if (words.length < 2 || words.length > 7) return false;
  // Exclude common sentence starters
  if (/^(a|an|the|it|we|in|on|for|as|to|this|that|these|those|when|if|so|here|there|let|suppose|consider|note|now|for example)\b/i.test(text)) {
    return false;
  }
  const capitalized = words.filter((w) => /^[A-Z]/.test(w)).length;
  return capitalized / words.length >= 0.7;
}

function classifyHeading(
  line: ExtractedLine,
  medianFontSize: number,
  currentLevel: number,
): HeadingClassification | null {
  const text = line.text.trim();
  if (isNoiseLine(text)) return null;

  // Level 1: Explicit UNIT / MODULE / CHAPTER / PART
  if (UNIT_PATTERN.test(text)) {
    return { level: 1, type: 'unit', label: text };
  }

  // Level 3+: Nested decimal headings (1.1, 1.1.1, 1.1.1.1 ... unlimited depth!)
  const multiNumMatch = text.match(MULTI_NUM_PATTERN);
  if (multiNumMatch) {
    const depth = multiNumMatch[1].split('.').length; // 1.1 => 2, 1.1.1 => 3
    const level = depth + 1; // 1.1 => L3 subtopic, 1.1.1 => L4 concept, no cap!
    return {
      level,
      type: depth === 2 ? 'subtopic' : 'concept',
      label: text,
    };
  }

  // Level 2: Dot-numbered main topics (e.g., "1. All about DBMS", "7. Introduction to ER-Model")
  const dotTopicMatch = text.match(DOT_TOPIC_PATTERN);
  if (dotTopicMatch) {
    const title = dotTopicMatch[2].trim();
    if (!isNoiseLine(title) && title.split(/\s+/).length <= 9) {
      return { level: 2, type: 'topic', label: text };
    }
  }

  // Level 4 (or nested under current topic/subtopic): Paren-numbered items like "1) Data Definition Language"
  const parenMatch = text.match(PAREN_SUBITEM_PATTERN);
  if (parenMatch) {
    const title = parenMatch[2].trim();
    if (!isNoiseLine(title) && title.split(/\s+/).length <= 8) {
      // Nest INSIDE current subtopic (L3 -> L4) or topic (L2 -> L3), never flatten at L2!
      const nestedLevel = currentLevel >= 3 ? 4 : 3;
      return {
        level: nestedLevel,
        type: nestedLevel >= 4 ? 'concept' : 'subtopic',
        label: title,
      };
    }
  }

  // Font-size based major headings (only when PDF actually provides varied font sizes)
  if (medianFontSize > 0 && line.fontSize >= medianFontSize * 1.45) {
    return { level: 1, type: 'unit', label: text };
  }
  if (medianFontSize > 0 && line.fontSize >= medianFontSize * 1.25 && isCleanTitleCase(text)) {
    return { level: 2, type: 'topic', label: text };
  }

  // Short descriptive colon headings (e.g. "Primary Key:") nested below current parent
  const colonMatch = text.match(COLON_HEADING_PATTERN);
  if (colonMatch) {
    const title = colonMatch[1].trim();
    if (!isNoiseLine(title) && title.split(/\s+/).length <= 5) {
      return {
        level: Math.min(Math.max(currentLevel + 1, 3), 5),
        type: currentLevel >= 3 ? 'concept' : 'subtopic',
        label: title,
      };
    }
  }

  // Clean standalone Title Case subheading line (e.g. "Database Languages", "Data Definition Language")
  if (
    isCleanTitleCase(text) &&
    currentLevel >= 1 &&
    !/[.,?!]$/.test(text) &&
    text.length <= 55
  ) {
    // Major "Introduction to X" lines start a new Unit/Section (L1) only if top-level
    if (/^Introduction to\s+/i.test(text) && currentLevel <= 1) {
      return { level: 1, type: 'unit', label: text };
    }
    return {
      level: 3,
      type: 'subtopic',
      label: text,
    };
  }

  return null;
}

function extractTopKeywords(text: string, limit = 5): string[] {
  const counts = new Map<string, number>();
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function sanitizeId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

/**
 * Builds a clean, noise-filtered hierarchical knowledge graph strictly from
 * extracted PDF structure (used as fallback when Gemini API is unavailable).
 *
 * Hierarchy:
 *   Subject (L0, e.g. DBMS)
 *     └── Unit / Section (L1)
 *           └── 1. Main Topic (L2)
 *                 └── Subtopic / 1.1 (L3)
 *                       └── 1) Item / 1.1.1 Concept (L4..N, unlimited depth)
 */
export function buildHeadingGraph(
  pages: ExtractedPage[],
  meta: { folderId: string; folderName: string; documentId: string; documentName: string },
): { nodes: KnowledgeNode[]; edges: KnowledgeEdge[] } {
  const medianFontSize = computeMedianFontSize(pages);
  const rootId = `subject_${sanitizeId(meta.folderId) || meta.folderId}`;

  const rootNode: KnowledgeNode = {
    id: rootId,
    parentNodeId: null,
    label: meta.folderName,
    type: 'subject',
    level: 0,
    summary: `Structured heading-wise notes grouped inside "${meta.folderName}".`,
    keywords: [],
    references: [],
  };

  const nodes: KnowledgeNode[] = [rootNode];
  const edges: KnowledgeEdge[] = [];
  const stack: KnowledgeNode[] = [rootNode];
  const bodyBuffers = new Map<string, string[]>();
  const refSeen = new Map<string, Set<number>>();
  const siblingLabels = new Map<string, Set<string>>();

  let headingCounter = 0;

  const ensureRef = (node: KnowledgeNode, pageNumber: number, snippet: string) => {
    let seen = refSeen.get(node.id);
    if (!seen) {
      seen = new Set<number>();
      refSeen.set(node.id, seen);
    }
    if (!seen.has(pageNumber) && node.references.length < 5) {
      seen.add(pageNumber);
      node.references.push({
        pageNumber,
        snippet: snippet.slice(0, 180),
      });
    }
  };

  for (const page of pages) {
    for (const line of page.lines) {
      const activeLevel = stack[stack.length - 1]?.level ?? 0;
      const heading = classifyHeading(line, medianFontSize, activeLevel);

      if (heading) {
        while (stack.length > 1 && stack[stack.length - 1].level >= heading.level) {
          stack.pop();
        }

        const parent = stack[stack.length - 1];
        const normLabel = heading.label.toLowerCase().trim();

        // Deduplicate identical sibling headings under the same parent
        let existingChildren = siblingLabels.get(parent.id);
        if (!existingChildren) {
          existingChildren = new Set<string>();
          siblingLabels.set(parent.id, existingChildren);
        }
        if (existingChildren.has(normLabel)) {
          continue;
        }
        existingChildren.add(normLabel);

        headingCounter += 1;
        const nodeId = `${meta.documentId}_h_${headingCounter}_${sanitizeId(heading.label) || 'node'}`;

        const newNode: KnowledgeNode = {
          id: nodeId,
          parentNodeId: parent.id,
          documentId: meta.documentId,
          documentName: meta.documentName,
          label: heading.label,
          type: heading.type,
          level: heading.level,
          summary: '',
          keywords: [],
          references: [
            {
              pageNumber: page.pageNumber,
              snippet: heading.label,
            },
          ],
        };

        refSeen.set(nodeId, new Set<number>([page.pageNumber]));
        bodyBuffers.set(nodeId, []);

        nodes.push(newNode);
        edges.push({
          id: `edge_${parent.id}__${nodeId}`,
          source: parent.id,
          target: nodeId,
          relation: 'contains',
        });

        stack.push(newNode);
      } else {
        const current = stack[stack.length - 1];
        if (current && current.id !== rootId) {
          const cleaned = line.text.replace(BULLET_PREFIX, '').trim();
          if (cleaned && !VIDEO_PLAYER_NOISE.test(cleaned)) {
            const buffer = bodyBuffers.get(current.id) ?? [];
            if (buffer.length < 12) {
              buffer.push(cleaned);
            }
            bodyBuffers.set(current.id, buffer);
            ensureRef(current, page.pageNumber, cleaned);
          }
        }
      }
    }
  }

  // Fallback: if no headings were detected in the PDF, attach page-level nodes.
  if (headingCounter === 0) {
    for (const page of pages) {
      const snippet = page.text.slice(0, 220).replace(/\s+/g, ' ').trim();
      if (!snippet) continue;

      const nodeId = `${meta.documentId}_page_${page.pageNumber}`;
      nodes.push({
        id: nodeId,
        parentNodeId: rootId,
        documentId: meta.documentId,
        documentName: meta.documentName,
        label: `${meta.documentName} — Page ${page.pageNumber}`,
        type: 'topic',
        level: 1,
        summary: snippet,
        keywords: extractTopKeywords(page.text),
        references: [{ pageNumber: page.pageNumber, snippet }],
      });
      edges.push({
        id: `edge_${rootId}__${nodeId}`,
        source: rootId,
        target: nodeId,
        relation: 'contains',
      });
    }
  } else {
    for (const node of nodes) {
      if (node.id === rootId) continue;
      const lines = bodyBuffers.get(node.id) ?? [];
      const joined = lines.join(' ').replace(/\s+/g, ' ').trim();
      node.summary = joined
        ? joined.slice(0, 320) + (joined.length > 320 ? '…' : '')
        : `Section extracted from ${meta.documentName}.`;
      node.keywords = extractTopKeywords(joined || node.label);
    }
  }

  const finalized = finalizeTree(nodes, edges, { maxChildrenFallback: 10 });
  return { nodes: finalized.nodes, edges: finalized.edges };
}
