# 01 — Environment Variables

Loaded in `apps/api/src/config/env.ts` (`apps/api/.env` first, then root `../../.env` fallback; `dotenv` defaults to `override: false`, so precedence is shell env > `apps/api/.env` > root `.env`).

*Last checked: 2026-12-29*

| Variable | Scope | Default | Purpose | Source |
| --- | --- | --- | --- | --- |
| `HOST` | API | `127.0.0.1` | Bind host (`Dockerfile.api` sets `0.0.0.0`) | `apps/api/src/config/env.ts:29` |
| `PORT` | API | `5000` | Express HTTP port | `apps/api/src/config/env.ts:30` |
| `VECTOR_STORE` | API | `local` | Vector backend (`local` or `chroma`) | `apps/api/src/config/env.ts:31` |
| `CHROMA_URL` | API | `http://localhost:8000` | ChromaDB server URL when `VECTOR_STORE=chroma` | `apps/api/src/config/env.ts:34` |
| `CHROMA_COLLECTION` | API | `knowledge_vault_chunks` | ChromaDB collection name | `apps/api/src/config/env.ts:35` |
| `CORS_ORIGIN` | API | `http://localhost:5173` | Allowed frontend origin | `apps/api/src/config/env.ts:36` |
| `ALLOW_NULL_ORIGIN` | API | `false` | Allow `Origin: null` (set to `true` by Electron main process) | `apps/api/src/config/env.ts:37` |
| `AI_PROVIDER` | API | auto / `gemini` | Active provider (`groq`, `gemini`, or `ollama`); auto-selects whichever is configured | `apps/api/src/config/env.ts` |
| `GROQ_API_KEY` | API | `""` | Optional Groq API key (`gsk_...`) | `apps/api/src/config/env.ts` |
| `GROQ_MODEL` | API | `openai/gpt-oss-120b` | Primary Groq model (pool rotates 3 models on `429`) | `apps/api/src/config/env.ts` |
| `GEMINI_API_KEY` | API | `""` | Optional Google Gemini API key | `apps/api/src/config/env.ts` |
| `GEMINI_MODEL` | API | `gemini-3.5-flash-lite` | Default Gemini model | `apps/api/src/config/env.ts` |
| `OLLAMA_BASE_URL` | API | `""` | Optional local Ollama server URL (e.g. `http://127.0.0.1:11434`) | `apps/api/src/config/env.ts` |
| `OLLAMA_MODEL` | API | `llama3.2` | Default Ollama model when `ollama` provider is active | `apps/api/src/config/env.ts` |
| `VITE_OFFLINE_DESKTOP` | Web | unset | Set to `true` to bypass web auth/landing for desktop builds | `apps/web/src/config/appMode.ts` |
