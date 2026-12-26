# 01 — Architecture Overview

*Last checked: 2026-12-25*

## Layers

| Layer | Path | Key Responsibility |
| --- | --- | --- |
| Shared contracts | `packages/shared/src/index.ts` | Single source of truth for DTOs (`SubjectFolder`, `KnowledgeGraph`, `StickyNote`, `GeneratedNote`) |
| Backend API | `apps/api/src/` | Express REST routes, local JSON/file stores, RAG pipeline, Groq/Gemini clients |
| Web Frontend | `apps/web/src/` | React 19 + Vite + Tailwind + React Flow mind-map UI, theme, shortcuts |
| Desktop Wrapper | `apps/desktop/` | Electron shell spawning bundled single-file API (`api-single/server.cjs`) |
| Tests | `apps/api/src/__tests__/`, `apps/web/src/**/*.test.*` | Vitest suites for RAG, API routes/stores, and frontend components/helpers |

## Document → Knowledge Graph Pipeline

| Step | Module | Behavior |
| --- | --- | --- |
| 1. Extract | `apps/api/src/rag/extractor.ts` | Parses `.pdf`, `.docx`, `.pptx`, `.md`, `.markdown`, `.txt` preserving page numbers |
| 2. Chunk | `apps/api/src/rag/chunker.ts` | Splits pages into metadata-rich chunks (`pageNumber`, `documentId`, `folderId`) |
| 3. Embed | `apps/api/src/rag/embedder.ts` | Generates deterministic L2-normalized local hash embeddings (no external call) |
| 4. Store | `apps/api/src/rag/localVectorStore.ts` | Persists vectors locally (`chromaStore.ts` optional when `VECTOR_STORE=chroma`) |
| 5. Build Tree | `apps/api/src/rag/pipeline.ts` | Uses Groq (3-model pool), Gemini, or offline heading parser (`hierarchyBuilder.ts`) |
| 6. Persist | `apps/api/src/modules/graph/` | Saves vault metadata, graphs, verbatim pages, and sticky notes to local files |
| 7. Explore | `apps/web/src/features/graph/` | Interactive mind-map, chunk search, sticky notes, read status, `.html`/`.png` export |

## Desktop Runtime Notes

- Electron (`apps/desktop/main.cjs`) opens the window immediately and starts the embedded `server.cjs` API in parallel; `useVaultState.ts` retries startup requests so no false offline banner flashes.
- `VITE_OFFLINE_DESKTOP=true` disables web-only auth/landing (`apps/web/src/config/appMode.ts`).
