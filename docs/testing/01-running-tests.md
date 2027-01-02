# 01 — Running Tests

All automated tests run via **Vitest** across both workspaces (`apps/api` and `apps/web`) with zero real external AI API calls. The legacy root `tests/*.test.mjs` suite has been migrated into `apps/api/src/__tests__/`.

*Last checked: 2027-01-02*

## Commands

| Scope | Command | Purpose |
| --- | --- | --- |
| Full verify pipeline | `pnpm verify` | Build (`shared`, `api`, `web`) + `typecheck` + `typecheck:test` + `pnpm test` |
| All tests (`api` + `web`) | `pnpm test` | Run both API and frontend Vitest suites |
| App typecheck | `pnpm typecheck` | Type-check app code (`api` + `web`) without emitting |
| Test typecheck | `pnpm typecheck:test` | Type-check test code (`api` + `web`) via `tsconfig.test.json` |
| API (`apps/api`) | `pnpm --filter @knowledge-vault/api test` | Run API Vitest suite (configured in `apps/api/vitest.config.ts`) |
| API watch | `pnpm --filter @knowledge-vault/api test:watch` | Run API Vitest in watch mode |
| API coverage | `pnpm --filter @knowledge-vault/api test:coverage` | Run API Vitest with v8 coverage report |
| Frontend (`apps/web`) | `pnpm --filter @knowledge-vault/web test` | Run frontend Vitest suite (`vitest run`) |
| Frontend watch | `pnpm --filter @knowledge-vault/web test:watch` | Run frontend Vitest in watch mode |
| Frontend typecheck | `pnpm --filter @knowledge-vault/web typecheck:test` | Type-check tests via `apps/web/tsconfig.test.json` |

## API & RAG Test Suite Map (`apps/api/src/__tests__/`)

| Test File | Tests | Covers |
| --- | --- | --- |
| `src/__tests__/lib/chunkerAndTree.test.ts` | 8 | `chunkPages`, `finalizeTree` (incl. parent cycles, 100+ children grouping, trailing-item merge), and `slugifyFilename` |
| `src/__tests__/lib/embedder.test.ts` | 2 | Deterministic L2-normalized local hash embeddings |
| `src/__tests__/lib/env.test.ts` | 3 | `.env` load precedence (`process.env` > `apps/api/.env` > root `../../.env`) |
| `src/__tests__/lib/errorHandler.test.ts` | 7 | `headersSent` guard, `MulterError` (`413`/`400`), `4xx` passthrough, `5xx` redaction |
| `src/__tests__/lib/extractor.test.ts` | 10 | Supported extensions, Markdown/TXT/PPTX parsing (incl. self-closing XML), legacy `.ppt` rejection, PDF cleanup and OCR fallback |
| `src/__tests__/lib/geminiHierarchy.test.ts` | 4 | JSON fence/trailing-comma extraction and multi-doc page snippet scoping |
| `src/__tests__/lib/groqClient.test.ts` | 2 | Caller `maxTokens` forwarding and `finish_reason: 'length'` truncation handling |
| `src/__tests__/lib/hierarchy.test.ts` | 3 | Multi-level heading graph, noise filtering, duplicate sibling stack, grouping fallback |
| `src/__tests__/lib/noteGenerator.test.ts` | 2 | Filename slugify and offline structured Markdown note generation |
| `src/__tests__/services/contentService.test.ts` | 4 | Heading trimming, cross-document isolation, effective ranges and the 25-page display limit |
| `src/__tests__/services/stores.test.ts` | 5 | Temp-workspace persistence, prototype-key safety, cascade `deleteDocument` |
| `src/__tests__/services/vectorStore.test.ts` | 2 | Local vector upsert, folder-scoped search, persistence, delete, corrupt backup & atomic save |
| `src/__tests__/routes/auth.routes.test.ts` | 5 | `scrypt` password hashing, `ENABLE_AUTH` gating, `401` guards, signup/login/logout & expiry |
| `src/__tests__/routes/documents.routes.test.ts` | 6 | Folder delete cleanup, validation, path traversal, multi-doc rebuild, AI-fail 502 guard, `totalPages` & clone safety |
| `src/__tests__/routes/settings.routes.test.ts` | 1 | `GET`/`POST /api/settings/api-key` masking, save, select, remove |
| `src/__tests__/routes/notes.routes.test.ts` | 3 | `404` checks, input validation, and offline `direct` note generation |
| `src/__tests__/integration/notesFlow.test.ts` | 1 | End-to-end create, list, download, delete, and post-delete `404` flow |
| `src/__tests__/integration/ragPipeline.test.ts` | 1 | End-to-end offline document pipeline (zero AI calls) |

## Frontend Test Suite Map (`apps/web/src/`)

| Test File | Env | Tests | Covers |
| --- | --- | --- | --- |
| `apps/web/src/features/documents/uploadValidation.test.ts` | node | 9 | Extension validation, legacy `.ppt` error priority, deduplication, 25 MB file and 15-file batch limits |
| `apps/web/src/features/documents/DocumentRow.test.tsx` | jsdom | 3 | Document details rendering (size/pages/chunks/badge), error message display, and delete callback interaction |
| `apps/web/src/features/documents/UploadModal.test.tsx` | jsdom | 5 | Folder mode toggle, `initialFolderId`, file errors/removal, state preserved across `folders` updates |
| `apps/web/src/features/documents/UploadFolderPicker.test.tsx` | jsdom | 6 | Empty-folder fallback, folder mode toggle styling/callbacks, PDF count singular/plural, active selection, controlled name/description inputs |
| `apps/web/src/features/graph/parsePdfBlocks.test.ts` | node | 5 | Dividers, headings, normalized bullets, lists, code, pipe, aligned & mixed numeric tables |
| `apps/web/src/features/graph/pdfBlockHelpers.test.ts` | node | 42 | Glyph and whitespace cleanup, hyphenated line joins, heading rules and limits, SQL and code line detection |
| `apps/web/src/features/graph/pdfTableRows.test.ts` | node | 23 | Token shape classification, row padding, column shape inference/consistency, sequential and fallback row splitting, context header ordering |
| `apps/web/src/features/graph/graphLayout.test.ts` | node | 4 | Auto-collapse threshold, column layout, orphan roots, popover z-index, screen-reader labels & focus ring |
| `apps/web/src/features/graph/useGraphKeyboardNav.test.tsx` | jsdom | 34 | Arrow moves (root, leaf, siblings, orphan roots, cycles, hidden nodes), `+`/`-`, `Enter`/`Space`, `Escape` order, ignored inputs, modifiers & modals |
| `apps/web/src/features/graph/GraphExportMenu.test.tsx` | jsdom | 3 | `Escape` closes the open menu and refocuses its button; ignored when closed or a modal is open |
| `apps/web/src/features/graph/StickyNoteComposer.test.tsx` | jsdom | 3 | Empty guard, color selection, trimmed submit, `Ctrl+Enter` & saving state |
| `apps/web/src/features/graph/StickyNoteCard.test.tsx` | jsdom | 4 | Content/timestamp/color styling, edit mode save/blank guard/cancel, color change & delete callbacks |
| `apps/web/src/features/graph/GraphSearchMatches.test.tsx` | jsdom | 4 | Empty state, match name/page/text rendering, open-page and clear callbacks |
| `apps/web/src/features/graph/useGraphSearch.test.tsx` | jsdom | 5 | Trimmed queries, node and page matches, blank input, errors, reset and late responses |
| `apps/web/src/features/graph/stickyNoteStyles.test.ts` | node | 6 | Unique color order, non-empty style metadata, key alignment, date formatting & invalid-date handling |
| `apps/web/src/features/graph/treeNodeTheme.test.ts` | node | 8 | Palette hex shades, `EXPORT_PALETTE` parity, `POPOVER_NOTE_COLORS` coverage, root/depth theme wrapping, box & text classes |
| `apps/web/src/features/graph/GraphSummaryTab.test.tsx` | jsdom | 6 | Summary text, keyword chips, empty fallback copy, and references rendering |
| `apps/web/src/features/graph/graphEdgeSettings.test.ts` | jsdom | 3 | Edge style normalization, fallback, `localStorage` persistence, subscriber notifications & reset |
| `apps/web/src/features/auth/useAuthSession.test.tsx` | jsdom | 4 | `localStorage` restore/corruption handling, server auth sync, signup/login/logout |
| `apps/web/src/features/auth/AuthPage.test.tsx` | jsdom | 4 | Mode toggle, password visibility, validation, submit/Google/forgot handlers, server auth mode |
| `apps/web/src/features/notes/CreatedNotesView.test.tsx` | jsdom | 1 | Combined title, folder and style search, unique options and reset |
| `apps/web/src/features/notes/MakeNotesModal.test.tsx` | jsdom | 5 | Conditional offline banner, custom prompt trim/submit, generating guards, reset |
| `apps/web/src/features/notes/parseMarkdown.test.ts` | node | 3 | Single-line fences, blank-line-less tables, prose `|` + `---` guard |
| `apps/web/src/components/SettingsModal.test.tsx` | jsdom | 4 | Tab/modal state, mocked API status/save/select payloads, quota & `.env` guards |
| `apps/web/src/components/settings/AppearanceTab.test.tsx` | jsdom | 8 | Appearance heading and description, all three theme options, active theme indication, and theme selection callbacks |
| `apps/web/src/components/settings/ThemePreviewCard.test.tsx` | jsdom | 6 | Theme labels and descriptions, selected styling, checkmark removal, and selection callback |
| `apps/web/src/components/settings/ShortcutsTab.test.tsx` | jsdom | 6 | Shortcut list rendering, key badge formatting, and modifier label display |
| `apps/web/src/components/ConfirmDeleteModal.test.tsx` | jsdom | 5 | Closed state, dialog `role`/`aria-modal` and text, Yes/No handlers, `Escape` key, backdrop vs dialog click |
| `apps/web/src/hooks/useVaultState.test.tsx` | jsdom | 2 | Auth-gated initial vault API fetches and full in-memory state reset on logout |
| `apps/web/src/lib/format.test.ts` | node | 29 | File size formatting, date formatting and invalid date fallback, ID prefix and uniqueness, file badges, case-insensitive extensions, unknown extension fallback |
| `apps/web/src/lib/shortcuts.test.ts` | jsdom | 9 | `isEditableTarget` (null/non-HTMLElement, form controls, `contenteditable` & nested children, non-editable elements) and `APP_SHORTCUTS` uniqueness & required fields |


## CI Workflow

`.github/workflows/ci.yml` uses `.nvmrc` (Node `24`), `permissions: contents: read`, `concurrency` cancellation, and `timeout-minutes: 15`, running on every push and pull request to `main`:
1. `verify` job: `pnpm install --frozen-lockfile`, build `shared`/`api`/`web`, `oxlint` (`web`), `pnpm typecheck`, `pnpm typecheck:test`, `node --check` on desktop entrypoints, `pnpm test`, and non-blocking `pnpm audit --prod --audit-level=high`
2. `docker` job: parallel Buildx verification of `Dockerfile.api` and `Dockerfile.web` (`push: false`, GHA cache)

`.github/workflows/release.yml` adds `concurrency`, runs a single `verify` job before the 3-OS desktop matrix (`needs: verify`), and publishes `SHA256SUMS.txt` alongside installers.
