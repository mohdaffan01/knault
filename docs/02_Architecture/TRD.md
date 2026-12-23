# 2. TRD — Technical Requirement Document

## 1. Architecture Overview
Knowledge Vault uses a **pnpm TypeScript monorepo** (`apps/web`, `apps/api`, `packages/shared`) with an asynchronous background processing pipeline for heavy PDF, OCR, vector indexing, and AI extraction workloads.

## 2. Technology Stack

| Category | Technology | Purpose |
| --- | --- | --- |
| Frontend | React.js + TypeScript + Vite | Single-page web application |
| Styling | Tailwind CSS v4 | Utility-first UI styling |
| Graph Visualization | React Flow (`@xyflow/react`) | Interactive hierarchical knowledge graph |
| Backend | Node.js + Express.js + TypeScript | REST API, auth, upload handling |
| Database | MongoDB | Users, documents, graph nodes/edges, notes metadata |
| AI Integration | Gemini API | Document-only topic, subtopic, concept, and relation extraction |
| PDF Processing | PDF.js | Page-wise text extraction and in-browser/server PDF handling |
| OCR | Tesseract.js | Text extraction for scanned/image-based PDFs |
| Vector Database | ChromaDB | Embedding storage & semantic topic/chunk retrieval |
| Background Jobs | Redis + BullMQ | Async pipeline for PDF → OCR → Chunking → Qdrant → Gemini |
| Authentication | JWT | Stateless user authentication & route protection |

## 3. Monorepo Structure
- `apps/web` (`@knowledge-vault/web`) — React frontend
- `apps/api` (`@knowledge-vault/api`) — Express API + BullMQ workers
- `packages/shared` (`@knowledge-vault/shared`) — Shared TypeScript types and contracts

## 4. Non-Functional Requirements
- **Strict Grounding:** Prompts and retrieval pipeline must constrain Gemini outputs to retrieved/extracted document chunks with page citations.
- **Non-blocking Uploads:** PDF processing runs in BullMQ workers so API requests return immediately with job/document status.
- **Type Safety:** Shared DTOs and graph types enforced via TypeScript across API and Web.
