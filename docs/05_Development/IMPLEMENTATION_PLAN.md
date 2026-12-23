# 6. Implementation Plan — Build Sequence

## Phase 1: Workspace & Infrastructure Setup
1. Monorepo setup (`pnpm` workspaces: `apps/api`, `apps/web`, `packages/shared`).
2. Local services via Docker (`MongoDB`, `Redis`, `Qdrant`) + `.env` configuration.
3. Express app skeleton, MongoDB connection, and shared TypeScript types.

## Phase 2: User & Document Management (Module 1)
4. User registration, login, password hashing, and JWT auth middleware.
5. PDF upload endpoint (`multer` validation for `.pdf` & size limits), document CRUD, status & history endpoints.

## Phase 3: PDF Processing Engine & Queue (Module 2)
6. Redis + BullMQ queue and worker setup.
7. Page-wise text extraction with `PDF.js`.
8. OCR fallback with `Tesseract.js` for scanned pages.
9. Text cleaning & page-tagged chunking.

## Phase 4: Vector Indexing & AI Knowledge Extraction (Module 3)
10. Qdrant collection setup and chunk embedding/indexing.
11. Gemini API integration with strict **Document-Only** system prompts and structured JSON output (topics, subtopics, concepts, relations, page references).
12. Persist `knowledge_nodes` and `knowledge_edges` in MongoDB.

## Phase 5: Knowledge Graph & Explorer APIs
13. API endpoints to fetch document graph (nodes + edges), node details, original PDF page content/file, and topic search.

## Phase 6: Frontend UI (Modules 4 & 5)
14. Auth pages & protected routes.
15. Document Vault Dashboard (upload dropzone, live status polling, history).
16. Interactive Knowledge Graph (`@xyflow/react` — hierarchical layout, expand/collapse, zoom/pan, search highlight).
17. Knowledge Explorer sidebar & PDF page reference viewer (`PDF.js`).

## Phase 7: Verification & Polish
18. End-to-end testing with normal text PDFs and scanned OCR PDFs.
19. Verify zero external hallucination (document-only grounding) and accurate page citations.
