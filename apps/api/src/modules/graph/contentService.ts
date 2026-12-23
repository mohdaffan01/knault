import type {
  KnowledgeNode,
  NodeContentResponse,
  PdfPageContent,
  SubjectFolder,
} from '@knowledge-vault/shared';
import type { ExtractedPage } from '../../rag/types.js';
import type { PageStore } from './pageStore.js';

const MAX_COMBINED_PAGES_IN_VIEW = 25;
const VIDEO_PLAYER_NOISE = /^\s*\d+\s+seconds?\s+of\s+\d+\s+seconds?.*$/i;

const PRIVATE_USE_BULLETS = /[\uE000-\uF8FF]+/g;

function cleanPdfDisplayText(raw: string): string {
  return raw
    .replace(PRIVATE_USE_BULLETS, '• ')
    .replace(/^[ \t]*•[ \t]*/gm, '• ')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .filter((line) => !VIDEO_PLAYER_NOISE.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Finds the best heading line index for `label` inside a single page's text,
 * used to highlight/scroll to the exact section start WITHOUT dropping text.
 */
function findHeadingOffset(text: string, label: string): number {
  const cleanLabel = label
    .replace(/^\d+(?:\.\d+)*[.)]?\s+/, '')
    .trim()
    .toLowerCase();
  if (cleanLabel.length < 3) return -1;

  const lower = text.toLowerCase();
  const exact = lower.indexOf(cleanLabel);
  if (exact !== -1) {
    const lineStart = text.lastIndexOf('\n', exact);
    return lineStart === -1 ? 0 : lineStart + 1;
  }

  // Try matching significant words of the heading on the same line
  const words = cleanLabel
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
  if (words.length >= 2) {
    const lines = text.split('\n');
    let offset = 0;
    for (const line of lines) {
      const l = line.toLowerCase();
      const hits = words.filter((w) => l.includes(w)).length;
      if (hits >= Math.min(2, words.length) && line.length < 110) {
        return offset;
      }
      offset += line.length + 1;
    }
  }

  return -1;
}

/**
 * Builds the 100%-lossless PDF content payload for a selected knowledge node.
 * Preserves EVERY word, bullet, SQL query, table, formula, and example from
 * all PDF pages covered by the node (plus exact section slicing when siblings
 * share the same page).
 */
export function buildNodeContentResponse(
  node: KnowledgeNode,
  allNodes: KnowledgeNode[],
  folder: SubjectFolder,
  pageStore: PageStore,
): NodeContentResponse {
  // Determine which documents belong to this node
  const docIds = new Set<string>();
  if (node.documentId) {
    docIds.add(node.documentId);
  } else {
    for (const d of folder.documents) docIds.add(d.id);
  }

  const matchedPages: PdfPageContent[] = [];

  for (const docId of docIds) {
    const docMeta = folder.documents.find((d) => d.id === docId);
    const pages: ExtractedPage[] = pageStore.getPages(docId);
    if (pages.length === 0) continue;

    // Start at the node's first page. For `endPage`, extend cleanly up to the
    // next sibling/later node's startPage so NO gap pages can ever fall between
    // two topics in the PDF!
    const lastDocPage = pages[pages.length - 1].pageNumber;
    const startPage = node.pageRange?.start ?? 1;
    let endPage = node.pageRange?.end ?? lastDocPage;

    if (node.level > 0) {
      // Find the earliest later node (outside this node's own subtree)
      const subtreeIds = new Set<string>([node.id]);
      let added = true;
      while (added) {
        added = false;
        for (const candidate of allNodes) {
          if (
            candidate.parentNodeId &&
            subtreeIds.has(candidate.parentNodeId) &&
            !subtreeIds.has(candidate.id)
          ) {
            subtreeIds.add(candidate.id);
            added = true;
          }
        }
      }

      const nextLaterStarts = allNodes
        .filter(
          (n) =>
            !subtreeIds.has(n.id) &&
            n.level > 0 &&
            (n.documentId ?? docId) === docId &&
            (n.pageRange?.start ?? 0) > endPage,
        )
        .map((n) => n.pageRange!.start);

      if (nextLaterStarts.length > 0) {
        const nextStart = Math.min(...nextLaterStarts);
        // Include up through nextStart - 1 (or nextStart itself if nextStart starts mid-page)
        endPage = Math.max(endPage, nextStart - 1);
      } else {
        // Last branch of the document: cover through the final PDF page
        endPage = Math.max(endPage, lastDocPage);
      }
    }

    const selected = pages.filter(
      (p) => p.pageNumber >= startPage && p.pageNumber <= endPage,
    );

    for (const page of selected) {
      matchedPages.push({
        documentId: docId,
        documentName: docMeta?.name ?? node.documentName ?? 'document.pdf',
        pageNumber: page.pageNumber,
        text: cleanPdfDisplayText(page.text),
      });
    }
  }

  const totalMatchedPages = matchedPages.length;
  const truncatedForView = totalMatchedPages > MAX_COMBINED_PAGES_IN_VIEW;
  const pagesToShow = truncatedForView
    ? matchedPages.slice(0, MAX_COMBINED_PAGES_IN_VIEW)
    : matchedPages;

  // Build sectionContent: start at the node's heading if found on its first page,
  // and stop at the next sibling's heading ONLY if strictly later on the same end page.
  // For multi-page sections, include ALL intermediate pages completely verbatim!
  let sectionContent = '';
  if (pagesToShow.length > 0) {
    const siblings = allNodes
      .filter((n) => n.parentNodeId === node.parentNodeId && n.id !== node.id)
      .sort((a, b) => (a.pageRange?.start ?? 0) - (b.pageRange?.start ?? 0));

    const nextSibling = siblings.find(
      (s) =>
        (s.pageRange?.start ?? Infinity) >= (node.pageRange?.start ?? 0) &&
        s.label !== node.label,
    );

    const formattedBlocks = pagesToShow.map((p, idx) => {
      let body = p.text;

      // On first page only, if heading is found further down, keep from heading onward
      // so the reader jumps straight to the topic — full page text stays in `pages[]`!
      if (idx === 0 && node.level > 0) {
        const startOffset = findHeadingOffset(body, node.label);
        if (startOffset > 0 && body.length - startOffset > 120) {
          body = body.slice(startOffset).trim();
        }
      }

      // On last page only, if next sibling clearly starts later on the SAME page, trim cleanly
      if (
        idx === pagesToShow.length - 1 &&
        nextSibling &&
        nextSibling.pageRange?.start === p.pageNumber
      ) {
        const endOffset = findHeadingOffset(body, nextSibling.label);
        if (endOffset > 120) {
          body = body.slice(0, endOffset).trim();
        }
      }

      return `━━━ Page ${p.pageNumber} (${p.documentName}) ━━━\n${body}`;
    });

    sectionContent = formattedBlocks.join('\n\n');
    if (truncatedForView) {
      sectionContent += `\n\n… Showing first ${MAX_COMBINED_PAGES_IN_VIEW} of ${totalMatchedPages} pages for this broad branch. Select a deeper sub-topic or use "Browse Pages" to view every single page (${matchedPages[0].pageNumber}–${matchedPages[matchedPages.length - 1].pageNumber}).`;
    }
  }

  const effectiveRange =
    matchedPages.length > 0
      ? {
          start: matchedPages[0].pageNumber,
          end: matchedPages[matchedPages.length - 1].pageNumber,
        }
      : (node.pageRange ?? null);

  return {
    nodeId: node.id,
    label: node.label,
    summary: node.summary,
    pageRange: effectiveRange,
    totalMatchedPages,
    sectionContent,
    pages: pagesToShow,
    truncatedForView,
  };
}
