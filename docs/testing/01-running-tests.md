# 01 — Running Tests

Backend/RAG unit tests run offline via Node's built-in test runner (`node --test tests/*.test.mjs`) with zero AI API calls. Frontend unit tests run in `apps/web` via Vitest and jsdom (no Testing Library).

*Last checked: 2026-12-26*

## Commands

| Scope | Command | Purpose |
| --- | --- | --- |
| Backend / RAG | `pnpm test` | Run offline Node.js unit tests in `tests/*.test.mjs` |
| Frontend (`apps/web`) | `pnpm --filter @knowledge-vault/web test` | Run Vitest suite once (`vitest run`) |
| Frontend watch | `pnpm --filter @knowledge-vault/web test:watch` | Run Vitest in watch mode |
| Frontend typecheck | `pnpm --filter @knowledge-vault/web typecheck:test` | Type-check tests via `apps/web/tsconfig.test.json` |

## Backend Test Suite Map

| Test File | Tests | Covers |
| --- | --- | --- |
| `tests/chunker.test.mjs` | 2 | Metadata preservation and empty-page skipping |
| `tests/embedder.test.mjs` | 2 | Deterministic L2-normalized local hash embeddings |
| `tests/extractor.test.mjs` | 5 | Supported extensions, Markdown/TXT/PPTX parsing, legacy `.ppt` rejection |
| `tests/hierarchy.test.mjs` | 2 | Multi-level heading graph and sibling grouping fallback |
| `tests/notes.test.mjs` | 2 | Filename slugify and offline Markdown note generation |
| `tests/ragPipeline.test.mjs` | 1 | End-to-end offline document pipeline (zero AI calls) |
| `tests/vectorStore.test.mjs` | 1 | Local vector upsert, search, persistence, and delete |

## Frontend Test Suite Map (`apps/web/src/`)

| Test File | Env | Tests | Covers |
| --- | --- | --- | --- |
| `apps/web/src/features/documents/uploadValidation.test.ts` | node | 6 | Extension validation, legacy `.ppt` error priority, deduplication |
| `apps/web/src/features/documents/UploadModal.test.tsx` | jsdom | 4 | Folder mode toggle, `initialFolderId`, file errors/removal, exact `onUpload` payload |
| `apps/web/src/features/graph/parsePdfBlocks.test.ts` | node | 4 | Dividers, headings, normalized bullets, lists, code, pipe & aligned tables |
| `apps/web/src/features/graph/graphLayout.test.ts` | node | 4 | Auto-collapse threshold, column layout, orphan roots, popover z-index |
| `apps/web/src/features/graph/StickyNoteComposer.test.tsx` | jsdom | 3 | Empty guard, color selection, trimmed submit, `Ctrl+Enter` & saving state |
| `apps/web/src/features/auth/useAuthSession.test.tsx` | jsdom | 2 | `localStorage` restore/corruption handling, email/Google login, logout |
| `apps/web/src/features/auth/AuthPage.test.tsx` | jsdom | 3 | Mode toggle, password visibility, validation, submit/Google/forgot handlers |
| `apps/web/src/features/notes/MakeNotesModal.test.tsx` | jsdom | 5 | Conditional offline banner, custom prompt trim/submit, generating guards, reset |
| `apps/web/src/components/SettingsModal.test.tsx` | jsdom | 4 | Tab/modal state, mocked API status/save/select payloads, quota & `.env` guards |

**Latest verified frontend run:** `35/35 passing` (9 files, `typecheck:test` passing, 2026-12-26).
