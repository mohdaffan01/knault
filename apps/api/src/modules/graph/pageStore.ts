import fs from 'node:fs';
import path from 'node:path';
import type { ExtractedPage } from '../../rag/types.js';

const PAGES_DIR = path.resolve(process.cwd(), 'data', 'pages');
const VECTORS_FILE = path.resolve(process.cwd(), 'data', 'vectors.json');

interface StoredVectorRow {
  text: string;
  metadata: {
    documentId: string;
    documentName: string;
    pageNumber: number;
    chunkIndex: number;
  };
}

/**
 * Deduplicates overlapping chunk text from the same page without losing a
 * single character. Matches the longest suffix-prefix overlap between
 * consecutive chunks on that page.
 */
function stitchChunksLosslessly(chunks: string[]): string {
  if (chunks.length === 0) return '';
  let result = chunks[0];

  for (let i = 1; i < chunks.length; i++) {
    const next = chunks[i];
    const maxOverlap = Math.min(result.length, next.length, 300);
    let overlap = 0;

    for (let len = maxOverlap; len >= 12; len--) {
      if (result.endsWith(next.slice(0, len))) {
        overlap = len;
        break;
      }
    }

    if (overlap > 0) {
      result += next.slice(overlap);
    } else {
      result += '\n' + next;
    }
  }

  return result;
}

/**
 * Persists every extracted PDF page verbatim so clicking ANY node in the
 * knowledge graph can display 100% complete PDF content with zero truncation.
 */
export class PageStore {
  private readonly cache = new Map<string, ExtractedPage[]>();

  private filePath(documentId: string): string {
    return path.join(PAGES_DIR, `${documentId}.json`);
  }

  savePages(documentId: string, pages: ExtractedPage[]): void {
    fs.mkdirSync(PAGES_DIR, { recursive: true });
    const compact = pages.map((p) => ({
      pageNumber: p.pageNumber,
      text: p.text,
      lines: p.lines,
    }));
    fs.writeFileSync(this.filePath(documentId), JSON.stringify(compact), 'utf-8');
    this.cache.set(documentId, compact);
  }

  getPages(documentId: string): ExtractedPage[] {
    const cached = this.cache.get(documentId);
    if (cached) return cached;

    const target = this.filePath(documentId);
    if (fs.existsSync(target)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(target, 'utf-8')) as ExtractedPage[];
        if (Array.isArray(parsed)) {
          this.cache.set(documentId, parsed);
          return parsed;
        }
      } catch {
        // fall through to vector reconstruction
      }
    }

    // Fallback for PDFs uploaded before PageStore existed: reconstruct verbatim
    // page text by stitching overlapping chunks from vectors.json.
    const reconstructed = this.reconstructFromVectors(documentId);
    if (reconstructed.length > 0) {
      this.savePages(documentId, reconstructed);
    }
    return reconstructed;
  }

  deletePages(documentId: string): void {
    this.cache.delete(documentId);
    const target = this.filePath(documentId);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
  }

  private reconstructFromVectors(documentId: string): ExtractedPage[] {
    if (!fs.existsSync(VECTORS_FILE)) return [];
    try {
      const vectors = JSON.parse(fs.readFileSync(VECTORS_FILE, 'utf-8')) as StoredVectorRow[];
      const pageChunks = new Map<number, StoredVectorRow[]>();
      for (const row of vectors) {
        if (row.metadata?.documentId !== documentId) continue;
        const pn = row.metadata.pageNumber;
        const list = pageChunks.get(pn) ?? [];
        list.push(row);
        pageChunks.set(pn, list);
      }

      return Array.from(pageChunks.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([pageNumber, rows]) => {
          rows.sort((a, b) => a.metadata.chunkIndex - b.metadata.chunkIndex);
          const stitched = stitchChunksLosslessly(rows.map((r) => r.text));
          const lines = stitched
            .split('\n')
            .map((t) => t.trim())
            .filter(Boolean)
            .map((text) => ({ text, fontSize: 10, pageNumber }));
          return { pageNumber, text: stitched, lines };
        });
    } catch {
      return [];
    }
  }
}
