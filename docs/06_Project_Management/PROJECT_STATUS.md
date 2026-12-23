# 7. Project Status

**Last Updated:** 2026-12-20

## Completed
- [x] **pnpm Monorepo Setup:** Configured `pnpm-workspace.yaml`, root `package.json`, `tsconfig.base.json`, `.gitignore`, and `.env.example`.
- [x] **Shared Package (`packages/shared`):** Created starter TypeScript types (`DocumentStatus`, `PageReference`, `KnowledgeNode`, `KnowledgeEdge`, `VaultDocument`, `SubjectFolder`).
- [x] **Backend Skeleton (`apps/api`):** Created TypeScript config, entry point (`src/index.ts`), and module folders (`auth`, `documents`, `pdf`, `ai`, `vector`, `graph`, `workers`, `config`, `middleware`).
- [x] **Separate RAG System (`apps/api/src/rag/`):** Built modular `extractor.ts` (PDF.js page-wise line extraction, silenced font warnings), `chunker.ts` (heading-aware overlapping chunks), `embedder.ts` (`LocalHashEmbedder`), `localVectorStore.ts` (zero-server local JSON cosine vector store, default), `chromaStore.ts` (ChromaDB adapter via `VECTOR_STORE=chroma`), `treeUtils.ts` (bottom-up `pageRange`, reading-order sorting, safety grouping at ≤10 children/node), `hierarchyBuilder.ts` (noise-filtered, unlimited-depth heading-wise fallback tree), `geminiHierarchy.ts` (2-pass Gemini Architect: Pass-1 exhaustive batch extraction + Pass-2 global consolidation into 5–10 units, 4–5+ levels deep, duplicate merging, 100% Pass-1 coverage guarantee, retry/fallback chain), and `pipeline.ts`.
- [x] **Lossless Page Store & Content Service (`apps/api/src/modules/graph/`):** Added `pageStore.ts` (verbatim page storage in `data/pages/<docId>.json` + lossless overlap-stitching reconstruction from `vectors.json`) and `contentService.ts` (gap-free `pageRange` span slicing + complete verbatim PDF notes per node).
- [x] **API & Infrastructure:** Added `docker-compose.yml` (ChromaDB), Express API routes (`/api/folders`, `/api/folders/:id/documents`, `/api/folders/:id/graph`, `/api/folders/:id/nodes/:nodeId/content`, `/api/folders/:id/rebuild-graph`, `/api/documents/:docId/pages/:pageNumber`, `/api/rag/search`), and local JSON-backed `VaultStore`.
- [x] **Created Notes Module (`Make Notes` → `.md`):** Added `GeneratedNote` shared type, backend `apps/api/src/modules/notes/` (`noteStore.ts`, `noteGenerator.ts` strictly document-only Gemini Markdown generator with fallback, `routes.ts`: `GET /api/notes`, `POST /api/folders/:folderId/nodes/:nodeId/make-notes`, `GET /api/notes/:noteId/download`, `DELETE /api/notes/:noteId`), **`Make Notes`** button in right sidebar (auto-downloads `.md` file), **`Created Notes`** sidebar section, `CreatedNotesView.tsx`, and zero-dependency `MarkdownView.tsx`.
- [x] **Per-Node Sticky Notes:** Added `StickyNote` shared types, backend `stickyNoteStore.ts` + CRUD routes (`/api/folders/:folderId/notes`, `/api/folders/:folderId/nodes/:nodeId/notes`, `PATCH`/`DELETE`), `StickyNotesPanel.tsx` (5 colours, inline edit, `Ctrl+Enter` save), `Sticky` tab in Explorer panel, in-graph floating note popover, and clickable note-count badges directly on graph nodes.
- [x] **Mark Read Progress:** Nodes support solid level-colour completion fill with recursive parent↔child propagation (`localStorage` persisted per folder).
- [x] **Left-to-Right Topic Tree Graph & Lossless Reader (`apps/web/src/features/graph/`):** Built custom `TreeNode.tsx` (left target / right source handles, progressive box sizing by depth, `+N / −` branch toggle, level-wise colours, soft borders, `#263b56` root) and upgraded `KnowledgeGraphView.tsx` with full-screen floating controls, curved bezier edges, resizable/hideable left sidebar (`KV` logo toggle) & right panel, `StickyNotesPanel`, `FormattedPdfContent`, and 4 tabs (`Notes`, `Sticky`, `Summary`, `Pages`).
- [x] **Build Verification:** `pnpm -r build` passes across `shared`, `api`, and `web`.
- [x] **Project Documentation & Agent Rules:** Organized `docs/` into categorized folders (`01_Product` through `06_Project_Management`) and created `.agents/rules/` + `.agents/workflows/`.

## In Progress / Next Up
- [ ] **ChromaDB Runtime:** Start ChromaDB (`docker compose up -d`) and test PDF upload + vector search end-to-end.
- [ ] **MongoDB & Auth (Phase 2):** Replace local JSON `VaultStore` with MongoDB and add JWT user auth.
- [ ] **OCR & BullMQ:** Add Tesseract.js fallback for scanned PDFs and Redis/BullMQ background workers.
- [ ] **AI Enhancement (Later):** Swap `LocalHashEmbedder` / `hierarchyBuilder` with Gemini API when ready.

## Blockers / Notes
- Ensure Docker Desktop (or cloud instances for MongoDB, Redis, Qdrant) and a `GEMINI_API_KEY` are available before running the full backend pipeline.
