# Project Rules — Knowledge Vault

## Core Principle: Document-Only Knowledge Generation
1. **No External Knowledge:** AI-generated notes, summaries, topics, subtopics, and relationships must come **strictly** from the user's uploaded PDF document.
2. **Mandatory Source References:** Every `KnowledgeNode` must include `references` (`pageNumber` + `snippet`) pointing back to the original PDF.
3. **Original PDF Accessibility:** The original PDF and page-level text must remain accessible so users can verify any node directly against the source page.
4. **Meaning Preservation:** Extraction prompts and chunking must preserve the original meaning and hierarchy of the document.

## Security & Data Isolation
- All document, graph, and Qdrant vector queries must be scoped by `userId` and `documentId`.
- Validate uploaded files strictly (PDF MIME type / magic bytes and size limits) before storing or queuing.
- Never commit `.env` files or API keys (`GEMINI_API_KEY`, `JWT_SECRET`).
