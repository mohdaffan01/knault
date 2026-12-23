import type { KnowledgeEdge, KnowledgeNode } from '@knowledge-vault/shared';

export interface ExtractedLine {
  text: string;
  fontSize: number;
  pageNumber: number;
}

export interface ExtractedPage {
  pageNumber: number;
  text: string;
  lines: ExtractedLine[];
}

export interface TextChunk {
  id: string;
  folderId: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  heading?: string;
  text: string;
}

export interface EmbeddedChunk extends TextChunk {
  embedding: number[];
}

export interface Embedder {
  readonly dimension: number;
  readonly name: string;
  embedText(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}

export interface VectorSearchResult {
  id: string;
  text: string;
  distance: number | null;
  metadata: {
    folderId: string;
    documentId: string;
    documentName: string;
    pageNumber: number;
    chunkIndex: number;
    heading: string;
  };
}

export interface VectorStore {
  readonly name: string;
  upsertChunks(chunks: EmbeddedChunk[]): Promise<void>;
  search(
    queryEmbedding: number[],
    options?: { folderId?: string; topK?: number },
  ): Promise<VectorSearchResult[]>;
  deleteByDocument(documentId: string): Promise<void>;
}

export interface RagPipelineInput {
  folderId: string;
  folderName: string;
  documentId: string;
  documentName: string;
  fileBuffer: Buffer;
}

export interface RagPipelineOutput {
  pageCount: number;
  chunkCount: number;
  vectorStore: string;
  storedInChroma: boolean;
  chromaError?: string;
  graphSource: 'gemini' | 'heading-parser';
  maxDepth: number;
  aiError?: string;
  pages: ExtractedPage[];
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}
