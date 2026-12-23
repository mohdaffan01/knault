import type { Embedder } from './types.js';

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'on', 'and', 'a', 'an', 'to', 'for', 'with',
  'by', 'as', 'from', 'that', 'this', 'it', 'are', 'be', 'or', 'was', 'were',
  'will', 'can', 'has', 'have', 'had', 'not', 'but', 'if', 'then', 'than',
]);

function fnv1aHash(str: string, seed = 2166136261): number {
  let hash = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

/**
 * Deterministic local embedding generator (feature hashing with L2 normalization).
 * Requires ZERO external AI models or API keys, so ChromaDB indexing and
 * vector similarity search work fully offline.
 *
 * Swap this class with a Gemini/OpenAI Embedder later via the same interface.
 */
export class LocalHashEmbedder implements Embedder {
  public readonly name = 'local-hash-embedder';
  public readonly dimension: number;

  constructor(dimension = 384) {
    this.dimension = dimension;
  }

  async embedText(text: string): Promise<number[]> {
    const vector = new Float64Array(this.dimension);
    const tokens = tokenize(text);

    if (tokens.length === 0) {
      return Array.from(vector);
    }

    // Unigrams
    for (const token of tokens) {
      const h1 = fnv1aHash(token);
      const h2 = fnv1aHash(token, 0x811c9dc5 ^ 0x9e3779b9);
      const index = h1 % this.dimension;
      const sign = (h2 & 1) === 0 ? 1 : -1;
      vector[index] += sign;
    }

    // Bigrams for local phrase context
    for (let i = 0; i < tokens.length - 1; i++) {
      const bigram = `${tokens[i]}_${tokens[i + 1]}`;
      const h1 = fnv1aHash(bigram);
      const index = h1 % this.dimension;
      vector[index] += 0.5;
    }

    // L2 normalize for cosine similarity
    let normSq = 0;
    for (let i = 0; i < this.dimension; i++) {
      normSq += vector[i] * vector[i];
    }
    const norm = Math.sqrt(normSq) || 1;
    return Array.from(vector, (v) => Number((v / norm).toFixed(6)));
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((text) => this.embedText(text)));
  }
}
