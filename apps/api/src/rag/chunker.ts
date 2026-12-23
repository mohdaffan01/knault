import type { ExtractedPage, TextChunk } from './types.js';

export interface ChunkerOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

const DEFAULT_CHUNK_SIZE = 700;
const DEFAULT_CHUNK_OVERLAP = 120;

const HEADING_HINT_PATTERN =
  /^(unit|module|chapter|section)\s+([ivxlcdm]+|\d+)\b|^\d+(\.\d+){0,4}\s+\S+/i;

function cleanText(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Splits extracted PDF pages into overlapping text chunks while preserving
 * exact pageNumber and nearest heading metadata for ChromaDB storage.
 */
export function chunkPages(
  pages: ExtractedPage[],
  meta: { folderId: string; documentId: string; documentName: string },
  options: ChunkerOptions = {},
): TextChunk[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const chunkOverlap = Math.min(options.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP, chunkSize - 50);

  const chunks: TextChunk[] = [];
  let globalIndex = 0;
  let currentHeading = '';

  for (const page of pages) {
    const cleaned = cleanText(page.text);
    if (!cleaned) continue;

    // Update currentHeading if the page contains a recognizable heading
    for (const line of page.lines) {
      if (line.text.length <= 100 && HEADING_HINT_PATTERN.test(line.text)) {
        currentHeading = line.text;
        break;
      }
    }

    let start = 0;
    while (start < cleaned.length) {
      let end = Math.min(start + chunkSize, cleaned.length);

      // Prefer breaking on whitespace/newline rather than mid-word
      if (end < cleaned.length) {
        const lastBreak = Math.max(
          cleaned.lastIndexOf('\n', end),
          cleaned.lastIndexOf('. ', end),
          cleaned.lastIndexOf(' ', end),
        );
        if (lastBreak > start + Math.floor(chunkSize * 0.6)) {
          end = lastBreak + 1;
        }
      }

      const text = cleaned.slice(start, end).trim();
      if (text.length > 0) {
        chunks.push({
          id: `${meta.documentId}_chunk_${globalIndex}`,
          folderId: meta.folderId,
          documentId: meta.documentId,
          documentName: meta.documentName,
          pageNumber: page.pageNumber,
          chunkIndex: globalIndex,
          heading: currentHeading || undefined,
          text,
        });
        globalIndex += 1;
      }

      if (end >= cleaned.length) break;
      start = Math.max(end - chunkOverlap, start + 1);
    }
  }

  return chunks;
}
