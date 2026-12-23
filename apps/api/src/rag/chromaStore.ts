import { ChromaClient } from 'chromadb';
import type { EmbeddedChunk, VectorSearchResult, VectorStore } from './types.js';

export interface ChromaStoreConfig {
  url: string;
  collectionName?: string;
}

/**
 * Isolated ChromaDB vector store adapter.
 * Always receives precomputed embeddings from our pluggable Embedder so
 * ChromaDB never calls an external AI model on its own.
 */
export class ChromaStore implements VectorStore {
  public readonly name = 'chromadb';
  private readonly client: ChromaClient;
  private readonly collectionName: string;

  constructor(config: ChromaStoreConfig) {
    const parsed = new URL(config.url);
    this.client = new ChromaClient({
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80,
      ssl: parsed.protocol === 'https:',
    });
    this.collectionName = config.collectionName ?? 'knowledge_vault_chunks';
  }

  private async getCollection() {
    return this.client.getOrCreateCollection({
      name: this.collectionName,
      metadata: { 'hnsw:space': 'cosine' },
      embeddingFunction: undefined,
    });
  }

  async upsertChunks(chunks: EmbeddedChunk[]): Promise<void> {
    if (chunks.length === 0) return;

    const collection = await this.getCollection();

    await collection.upsert({
      ids: chunks.map((chunk) => chunk.id),
      embeddings: chunks.map((chunk) => chunk.embedding),
      documents: chunks.map((chunk) => chunk.text),
      metadatas: chunks.map((chunk) => ({
        folderId: chunk.folderId,
        documentId: chunk.documentId,
        documentName: chunk.documentName,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        heading: chunk.heading ?? '',
      })),
    });
  }

  async search(
    queryEmbedding: number[],
    options: { folderId?: string; topK?: number } = {},
  ): Promise<VectorSearchResult[]> {
    const collection = await this.getCollection();
    const topK = options.topK ?? 6;

    const result = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: topK,
      where: options.folderId ? { folderId: options.folderId } : undefined,
    });

    const ids = result.ids?.[0] ?? [];
    const docs = result.documents?.[0] ?? [];
    const distances = result.distances?.[0] ?? [];
    const metadatas = result.metadatas?.[0] ?? [];

    return ids.map((id, idx) => {
      const meta = (metadatas[idx] ?? {}) as Record<string, unknown>;
      return {
        id,
        text: docs[idx] ?? '',
        distance: distances[idx] ?? null,
        metadata: {
          folderId: String(meta.folderId ?? ''),
          documentId: String(meta.documentId ?? ''),
          documentName: String(meta.documentName ?? ''),
          pageNumber: Number(meta.pageNumber ?? 0),
          chunkIndex: Number(meta.chunkIndex ?? 0),
          heading: String(meta.heading ?? ''),
        },
      };
    });
  }

  async deleteByDocument(documentId: string): Promise<void> {
    const collection = await this.getCollection();
    await collection.delete({
      where: { documentId },
    });
  }
}
