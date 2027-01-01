import path from 'node:path';
import dotenv from 'dotenv';
import {
  DEFAULT_OLLAMA_MODEL,
  normalizeOllamaBaseUrl,
} from '../rag/ollamaClient.js';

// Load local apps/api/.env before monorepo root .env because dotenv defaults to override: false.
// Precedence: shell/process env > apps/api/.env > monorepo root ../../.env.
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const rawGeminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
const geminiApiKey =
  rawGeminiKey && rawGeminiKey !== 'your_gemini_api_key' ? rawGeminiKey : '';

const rawGroqKey = process.env.GROQ_API_KEY?.trim() ?? '';
const groqApiKey =
  rawGroqKey && rawGroqKey !== 'your_groq_api_key' ? rawGroqKey : '';

const rawOllamaUrl = process.env.OLLAMA_BASE_URL?.trim() ?? '';
const ollamaBaseUrl = rawOllamaUrl
  ? (normalizeOllamaBaseUrl(rawOllamaUrl) ?? '')
  : '';

const rawProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
const aiProvider = (
  rawProvider === 'ollama'
    ? 'ollama'
    : groqApiKey && !geminiApiKey
      ? 'groq'
      : geminiApiKey && !groqApiKey
        ? 'gemini'
        : ollamaBaseUrl && !groqApiKey && !geminiApiKey
          ? 'ollama'
          : rawProvider === 'groq'
            ? 'groq'
            : 'gemini'
) as 'gemini' | 'groq' | 'ollama';

const parsedPort = Number(process.env.PORT || 5000);
const port =
  Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535
    ? parsedPort
    : 5000;

export const env = {
  host: process.env.HOST?.trim() || '127.0.0.1',
  port,
  vectorStore: (process.env.VECTOR_STORE === 'chroma' ? 'chroma' : 'local') as
    | 'local'
    | 'chroma',
  chromaUrl: process.env.CHROMA_URL || 'http://localhost:8000',
  chromaCollection: process.env.CHROMA_COLLECTION || 'knowledge_vault_chunks',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  allowNullOrigin: process.env.ALLOW_NULL_ORIGIN === 'true',
  geminiApiKey,
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  groqApiKey,
  groqModel: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
  ollamaBaseUrl,
  ollamaModel: process.env.OLLAMA_MODEL?.trim() || DEFAULT_OLLAMA_MODEL,
  aiProvider,
};
