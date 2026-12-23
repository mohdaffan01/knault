import path from 'node:path';
import dotenv from 'dotenv';

// Load monorepo root .env first (if present), then local apps/api/.env overrides.
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

const rawGeminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
const geminiApiKey =
  rawGeminiKey && rawGeminiKey !== 'your_gemini_api_key' ? rawGeminiKey : '';

const rawGroqKey = process.env.GROQ_API_KEY?.trim() ?? '';
const groqApiKey =
  rawGroqKey && rawGroqKey !== 'your_groq_api_key' ? rawGroqKey : '';

const rawProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
const aiProvider = (
  groqApiKey && !geminiApiKey
    ? 'groq'
    : geminiApiKey && !groqApiKey
      ? 'gemini'
      : rawProvider === 'groq'
        ? 'groq'
        : 'gemini'
) as 'gemini' | 'groq';

export const env = {
  port: Number(process.env.PORT || 5000),
  vectorStore: (process.env.VECTOR_STORE === 'chroma' ? 'chroma' : 'local') as
    | 'local'
    | 'chroma',
  chromaUrl: process.env.CHROMA_URL || 'http://localhost:8000',
  chromaCollection: process.env.CHROMA_COLLECTION || 'knowledge_vault_chunks',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  geminiApiKey,
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  groqApiKey,
  groqModel: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
  aiProvider,
};
