# 5. Backend Schema — Data Model

## A. MongoDB Collections

### 1. `users`
- `_id`: ObjectId
- `name`: string
- `email`: string (unique, indexed)
- `passwordHash`: string
- `createdAt`: Date
- `updatedAt`: Date

### 2. `documents`
- `_id`: ObjectId
- `userId`: ObjectId (ref: `users`, indexed)
- `title`: string
- `originalFilename`: string
- `storagePath`: string (local path or object key)
- `fileSize`: number
- `pageCount`: number
- `status`: `'uploaded' | 'extracting' | 'ocr_processing' | 'indexing' | 'generating_graph' | 'ready' | 'failed'`
- `errorMessage`: string (optional)
- `createdAt`: Date
- `updatedAt`: Date

### 3. `document_pages`
- `_id`: ObjectId
- `documentId`: ObjectId (ref: `documents`, indexed)
- `pageNumber`: number
- `rawText`: string
- `usedOcr`: boolean

### 4. `knowledge_nodes`
- `_id`: ObjectId
- `documentId`: ObjectId (ref: `documents`, indexed)
- `nodeId`: string (unique within document, e.g. `topic-1`)
- `parentNodeId`: string | null (for hierarchy expand/collapse)
- `label`: string
- `type`: `'topic' | 'subtopic' | 'concept'`
- `summary`: string (strictly document-grounded)
- `keywords`: string[]
- `references`: `{ pageNumber: number; snippet: string }[]`

### 5. `knowledge_edges`
- `_id`: ObjectId
- `documentId`: ObjectId (ref: `documents`, indexed)
- `edgeId`: string
- `source`: string (`nodeId`)
- `target`: string (`nodeId`)
- `relation`: string (e.g. `includes`, `depends_on`, `relates_to`)

---

## B. ChromaDB Vector Collection (`knowledge_vault_chunks`)
- **Vector:** Precomputed embedding (currently `LocalHashEmbedder`, 384-dim, zero AI — swappable with Gemini/OpenAI embeddings later)
- **Document:** Cleaned text chunk
- **Metadata:**
  - `folderId`: string
  - `documentId`: string
  - `documentName`: string
  - `pageNumber`: number
  - `chunkIndex`: number
  - `heading`: string

---

## C. Redis / BullMQ Queue (`pdf-processing`)
- **Job Payload:**
  - `documentId`: string
  - `userId`: string
  - `storagePath`: string
