# 01 — Environment Variables

Loaded in `apps/api/src/config/env.ts` (root `.env` first, then `apps/api/.env` overrides).

*Last checked: 2026-12-25*

| Variable | Scope | Default | Purpose | Source |
| --- | --- | --- | --- | --- |
| `PORT` | API | `5000` | Express HTTP port | `apps/api/src/config/env.ts:28` |
| `VECTOR_STORE` | API | `local` | Vector backend (`local` or `chroma`) | `apps/api/src/config/env.ts:29` |
| `CHROMA_URL` | API | `http://localhost:8000` | ChromaDB server URL when `VECTOR_STORE=chroma` | `apps/api/src/config/env.ts:32` |
| `CHROMA_COLLECTION` | API | `knowledge_vault_chunks` | ChromaDB collection name | `apps/api/src/config/env.ts:33` |
| `CORS_ORIGIN` | API | `http://localhost:5173` | Allowed frontend origin | `apps/api/src/config/env.ts:34` |
| `AI_PROVIDER` | API | auto / `gemini` | Active provider (`groq` or `gemini`); auto-selects whichever key is present | `apps/api/src/config/env.ts:16` |
| `GROQ_API_KEY` | API | `""` | Optional Groq API key (`gsk_...`) | `apps/api/src/config/env.ts:12` |
| `GROQ_MODEL` | API | `openai/gpt-oss-120b` | Primary Groq model (pool rotates 3 models on `429`) | `apps/api/src/config/env.ts:38` |
| `GEMINI_API_KEY` | API | `""` | Optional Google Gemini API key | `apps/api/src/config/env.ts:8` |
| `GEMINI_MODEL` | API | `gemini-3.5-flash-lite` | Default Gemini model | `apps/api/src/config/env.ts:36` |
| `VITE_OFFLINE_DESKTOP` | Web | unset | Set to `true` to bypass web auth/landing for desktop builds | `apps/web/src/config/appMode.ts` |
