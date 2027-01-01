export {
  extractDocumentPages,
  extractPdfPages,
  isSupportedDocumentExtension,
} from './extractor.js';
export { chunkPages } from './chunker.js';
export { LocalHashEmbedder } from './embedder.js';
export { ChromaStore } from './chromaStore.js';
export { LocalVectorStore } from './localVectorStore.js';
export { buildHeadingGraph } from './hierarchyBuilder.js';
export {
  buildGeminiHierarchy,
  consolidateExistingOutline,
  mergeNewBatchIntoExistingGraph,
} from './geminiHierarchy.js';
export { finalizeTree } from './treeUtils.js';
export { RagSystem } from './pipeline.js';
export {
  callOllamaChat,
  DEFAULT_OLLAMA_BASE_URL,
  DEFAULT_OLLAMA_MODEL,
  normalizeOllamaBaseUrl,
} from './ollamaClient.js';
export type { VectorStoreMode, RagSystemConfig } from './pipeline.js';
export type { AiTreeNode, GeminiHierarchyOptions } from './geminiHierarchy.js';
export type {
  ExtractedLine,
  ExtractedPage,
  TextChunk,
  EmbeddedChunk,
  Embedder,
  VectorStore,
  VectorSearchResult,
  RagPipelineInput,
  RagPipelineOutput,
} from './types.js';
