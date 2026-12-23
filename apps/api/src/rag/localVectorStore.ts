import fs from 'node:fs';
import path from 'node:path';
import type { EmbeddedChunk, VectorSearchResult, VectorStore } from './types.js';

interface StoredVectorRecord {
  id: string;
  embedding: number[];
  text: string;
  metadata: {
    folderId: string;
    documentId: string;
    documentName: string;
    pageNumber: number;
    chunkIndex: number;
    heading: string;
  };
}

function cosineDistance(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 1;
  return Number((1 - dot / denom).toFixed(6));
}

/**
 * Zero-server local JSON vector store implementing the same VectorStore
 * interface as ChromaStore. Great for local development without Docker.
 * Switch to ChromaDB anytime with VECTOR_STORE=chroma in .env.
 */
export class LocalVectorStore implements VectorStore {
  public readonly name = 'local-json';
  private readonly filePath: string;
  private records: StoredVectorRecord[];

  constructor(filePath?: string) {
    this.filePath =
      filePath ?? path.resolve(process.cwd(), 'data', 'vectors.json');
    this.records = this.load();
  }

  private load(): StoredVectorRecord[] {
    try {
      if (!fs.existsSync(this.filePath)) return [];
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StoredVectorRecord[]) : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.records), 'utf-8');
  }

  async upsertChunks(chunks: EmbeddedChunk[]): Promise<void> {
    if (chunks.length === 0) return;

    const indexById = new Map(this.records.map((r, i) => [r.id, i]));

    for (const chunk of chunks) {
      const record: StoredVectorRecord = {
        id: chunk.id,
        embedding: chunk.embedding,
        text: chunk.text,
        metadata: {
          folderId: chunk.folderId,
          documentId: chunk.documentId,
          documentName: chunk.documentName,
          pageNumber: chunk.pageNumber,
          chunkIndex: chunk.chunkIndex,
          heading: chunk.heading ?? '',
        },
      };

      const existingIdx = indexById.get(chunk.id);
      if (existingIdx !== undefined) {
        this.records[existingIdx] = record;
      } else {
        indexById.set(chunk.id, this.records.length);
        this.records.push(record);
      }
    }

    this.save();
  }

  async search(
    queryEmbedding: number[],
    options: { folderId?: string; topK?: number } = {},
  ): Promise<VectorSearchResult[]> {
    const topK = options.topK ?? 6;

    const candidates = options.folderId
      ? this.records.filter((r) => r.metadata.folderId === options.folderId)
      : this.records;

    return candidates
      .map((record) => ({
        id: record.id,
        text: record.text,
        distance: cosineDistance(queryEmbedding, record.embedding),
        metadata: record.metadata,
      }))
      .sort((a, b) => (a.distance ?? 1) - (b.distance ?? 1))
      .slice(0, topK);
  }

  async deleteByDocument(documentId: string): Promise<void> {
    const before = this.records.length;
    this.records = this.records.filter(
      (record) => record.metadata.documentId !== documentId,
    );
    if (this.records.length !== before) {
      this.save();
    }
  }
}
