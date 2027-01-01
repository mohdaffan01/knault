import { chunkPages } from './chunker.js';
import { ChromaStore } from './chromaStore.js';
import { LocalHashEmbedder } from './embedder.js';
import { extractDocumentPages } from './extractor.js';
import { buildGeminiHierarchy } from './geminiHierarchy.js';
import { buildHeadingGraph } from './hierarchyBuilder.js';
import { LocalVectorStore } from './localVectorStore.js';
import type {
  EmbeddedChunk,
  Embedder,
  RagPipelineInput,
  RagPipelineOutput,
  VectorSearchResult,
  VectorStore,
} from './types.js';

import { DEFAULT_GROQ_MODEL } from './groqClient.js';
import { DEFAULT_OLLAMA_MODEL } from './ollamaClient.js';

export type VectorStoreMode = 'local' | 'chroma';
export type AiProvider = 'gemini' | 'groq' | 'ollama';

export interface RagSystemConfig {
  mode?: VectorStoreMode;
  chromaUrl?: string;
  collectionName?: string;
  localStorePath?: string;
  embedder?: Embedder;
  vectorStore?: VectorStore;
  geminiApiKey?: string;
  geminiModel?: string;
  groqApiKey?: string;
  groqModel?: string;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
  aiProvider?: AiProvider;
}

export interface ProviderQuotaState {
  exceeded: boolean;
  message: string | null;
  at: string | null;
}

export function isQuotaErrorMessage(message?: string): boolean {
  if (!message) return false;
  return /\b429\b|quota|rate limit|resource_exhausted|quota exceeded|rate limit exceeded|tokens per day|\btpd\b|\brpd\b/i.test(
    message,
  );
}

/**
 * Self-contained RAG pipeline manager.
 * Steps:
 *   1. PDF Extract (page-wise text + font sizes)
 *   2. Heading-aware Chunking
 *   3. Local deterministic Embeddings (swappable later)
 *   4. Vector Store (Local JSON by default, or ChromaDB when VECTOR_STORE=chroma)
 *   5. Hierarchical Tree Graph (Gemini AI if GEMINI_API_KEY is set, otherwise heading parser)
 */
export class RagSystem {
  public readonly embedder: Embedder;
  public readonly vectorStore: VectorStore;
  public geminiApiKey: string;
  public readonly geminiModel: string;
  public groqApiKey: string;
  public readonly groqModel: string;
  public ollamaBaseUrl: string;
  public ollamaModel: string;
  public aiProvider: AiProvider;
  public quotaState: Record<AiProvider, ProviderQuotaState> = {
    gemini: { exceeded: false, message: null, at: null },
    groq: { exceeded: false, message: null, at: null },
    ollama: { exceeded: false, message: null, at: null },
  };

  constructor(config: RagSystemConfig = {}) {
    this.embedder = config.embedder ?? new LocalHashEmbedder(384);
    this.geminiApiKey = config.geminiApiKey?.trim() ?? '';
    this.geminiModel = config.geminiModel?.trim() || 'gemini-3.5-flash-lite';
    this.groqApiKey = config.groqApiKey?.trim() ?? '';
    this.groqModel = config.groqModel?.trim() || DEFAULT_GROQ_MODEL;
    this.ollamaBaseUrl = config.ollamaBaseUrl?.trim() ?? '';
    this.ollamaModel = config.ollamaModel?.trim() || DEFAULT_OLLAMA_MODEL;
    this.aiProvider =
      config.aiProvider ??
      (this.groqApiKey && !this.geminiApiKey
        ? 'groq'
        : this.ollamaBaseUrl && !this.geminiApiKey && !this.groqApiKey
          ? 'ollama'
          : 'gemini');

    if (config.vectorStore) {
      this.vectorStore = config.vectorStore;
    } else if (config.mode === 'chroma' && config.chromaUrl) {
      this.vectorStore = new ChromaStore({
        url: config.chromaUrl,
        collectionName: config.collectionName,
      });
    } else {
      this.vectorStore = new LocalVectorStore(config.localStorePath);
    }
  }

  get activeProvider(): AiProvider {
    if (this.aiProvider === 'ollama' && this.ollamaBaseUrl) return 'ollama';
    if (this.aiProvider === 'groq' && this.groqApiKey) return 'groq';
    if (this.aiProvider === 'gemini' && this.geminiApiKey) return 'gemini';
    if (this.groqApiKey) return 'groq';
    if (this.ollamaBaseUrl) return 'ollama';
    return 'gemini';
  }

  get activeApiKey(): string {
    if (this.activeProvider === 'ollama') return '';
    return this.activeProvider === 'groq' ? this.groqApiKey : this.geminiApiKey;
  }

  get activeBaseUrl(): string | undefined {
    return this.activeProvider === 'ollama' && this.ollamaBaseUrl
      ? this.ollamaBaseUrl
      : undefined;
  }

  get activeModel(): string {
    if (this.activeProvider === 'ollama') return this.ollamaModel;
    return this.activeProvider === 'groq' ? this.groqModel : this.geminiModel;
  }

  get aiEnabled(): boolean {
    return this.activeProvider === 'ollama'
      ? Boolean(this.ollamaBaseUrl)
      : Boolean(this.activeApiKey);
  }

  setGeminiApiKey(apiKey: string): void {
    this.geminiApiKey = apiKey.trim();
    this.clearQuotaError('gemini');
  }

  setGroqApiKey(apiKey: string): void {
    this.groqApiKey = apiKey.trim();
    this.clearQuotaError('groq');
  }

  setOllamaConfig(baseUrl: string, model?: string): void {
    this.ollamaBaseUrl = baseUrl.trim();
    if (model !== undefined) {
      this.ollamaModel = model.trim() || DEFAULT_OLLAMA_MODEL;
    }
    this.clearQuotaError('ollama');
  }

  setAiProvider(provider: AiProvider): void {
    this.aiProvider = provider;
  }

  recordAiResult(provider: AiProvider, errorMessage?: string): void {
    if (!errorMessage) {
      this.clearQuotaError(provider);
      return;
    }
    if (isQuotaErrorMessage(errorMessage)) {
      this.quotaState[provider] = {
        exceeded: true,
        message: errorMessage.slice(0, 260),
        at: new Date().toISOString(),
      };
    }
  }

  clearQuotaError(provider: AiProvider): void {
    this.quotaState[provider] = { exceeded: false, message: null, at: null };
  }

  async processDocument(input: RagPipelineInput): Promise<RagPipelineOutput> {
    // 1. Extract text page/slide-by-page (PDF, MD, TXT, DOCX, PPTX)
    const pages = await extractDocumentPages(input.fileBuffer, input.documentName);

    // 2. Chunk cleaned text with pageNumber + heading metadata
    const chunks = chunkPages(pages, {
      folderId: input.folderId,
      documentId: input.documentId,
      documentName: input.documentName,
    });

    // 3. Generate local deterministic embeddings
    const embeddings = await this.embedder.embedBatch(chunks.map((c) => c.text));
    const embeddedChunks: EmbeddedChunk[] = chunks.map((chunk, i) => ({
      ...chunk,
      embedding: embeddings[i],
    }));

    // 4. Store in active Vector Store (Local JSON by default, or ChromaDB when VECTOR_STORE=chroma)
    let storedInChroma = false;
    let chromaError: string | undefined;
    try {
      await this.vectorStore.upsertChunks(embeddedChunks);
      storedInChroma = true;
    } catch (error) {
      chromaError =
        error instanceof Error
          ? error.message
          : `Failed to store chunks in ${this.vectorStore.name}.`;
    }

    // 5. Build unlimited-depth hierarchical graph:
    //    Use Gemini AI when GEMINI_API_KEY is configured, else fall back to heading parser.
    let graphSource: 'gemini' | 'heading-parser' = 'heading-parser';
    let aiError: string | undefined;
    let graph: { nodes: RagPipelineOutput['nodes']; edges: RagPipelineOutput['edges'] };

    if (this.aiEnabled) {
      try {
        graph = await buildGeminiHierarchy(
          pages,
          {
            folderId: input.folderId,
            folderName: input.folderName,
            documentId: input.documentId,
            documentName: input.documentName,
          },
          {
            apiKey: this.activeApiKey,
            baseUrl: this.activeBaseUrl,
            model: this.activeModel,
            provider: this.activeProvider,
          },
        );
        graphSource = 'gemini';
        this.clearQuotaError(this.activeProvider);
      } catch (error) {
        aiError =
          error instanceof Error ? error.message : 'AI extraction failed.';
        this.recordAiResult(this.activeProvider, aiError);
        graph = buildHeadingGraph(pages, {
          folderId: input.folderId,
          folderName: input.folderName,
          documentId: input.documentId,
          documentName: input.documentName,
        });
      }
    } else {
      graph = buildHeadingGraph(pages, {
        folderId: input.folderId,
        folderName: input.folderName,
        documentId: input.documentId,
        documentName: input.documentName,
      });
    }

    const maxDepth = Math.max(0, ...graph.nodes.map((n) => n.level));

    return {
      pageCount: pages.length,
      chunkCount: chunks.length,
      vectorStore: this.vectorStore.name,
      storedInChroma,
      chromaError,
      graphSource,
      maxDepth,
      aiError,
      pages,
      nodes: graph.nodes,
      edges: graph.edges,
    };
  }

  async search(
    query: string,
    options: { folderId?: string; topK?: number } = {},
  ): Promise<VectorSearchResult[]> {
    const queryEmbedding = await this.embedder.embedText(query);
    return this.vectorStore.search(queryEmbedding, options);
  }
}
