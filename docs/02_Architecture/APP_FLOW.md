# 3. App Flow — User Journey

## End-to-End Flow
`Register / Login → Dashboard → Upload PDF → Background Processing → Interactive Knowledge Graph → Knowledge Explorer & PDF Reference`

## Step-by-Step Journey

### 1. Authentication
- New users register with name, email, and password; existing users log in.
- Server issues a JWT token used for all document and graph requests.

### 2. Document Upload & Management
- User uploads a PDF on the dashboard.
- Backend validates file type/size, stores the PDF, creates a Document record (`status: uploaded`), and enqueues a BullMQ job.
- Dashboard shows live processing stages: `uploaded → extracting → ocr_processing → indexing → generating_graph → ready` (or `failed`).

### 3. Background Processing Pipeline (Async)
1. **PDF Extraction (PDF.js):** Extract page-wise text while preserving `pageNumber`.
2. **OCR Fallback (Tesseract.js):** Run OCR on pages with little/no selectable text (scanned PDFs).
3. **Cleaning & Chunking:** Clean text and split into chunks tagged with `documentId` and `pageNumber`.
4. **Vector Indexing (Qdrant):** Generate embeddings and store chunks + page metadata in Qdrant.
5. **AI Knowledge Extraction (Gemini API):** Extract main topics, subtopics, concepts, keywords, summaries, and relationships strictly from document chunks with page references.
6. **Persist Graph:** Save nodes and edges to MongoDB and mark document `ready`.

### 4. Interactive Knowledge Graph
- User opens a `ready` document to view its hierarchical knowledge graph (React Flow).
- User can zoom, pan, expand/collapse topic branches, and see cross-concept connections.

### 5. Knowledge Explorer & PDF Reference
- Clicking any node opens its detailed notes, keywords, subtopics, and page references in the Explorer panel.
- Clicking a page reference opens/jumps to the original PDF page content so the user can verify the source directly.
- User can search topics/concepts inside the document to highlight and jump to matching nodes.
