# 1. PRD — Product Requirement Document

## Project Name
**Knowledge Vault**

## 1. Overview
Knowledge Vault is an AI-powered Knowledge Management System that transforms uploaded PDF documents into interactive graphical notes. Users can upload study materials, books, or subject-related PDFs, and the system extracts main topics, subtopics, and concepts into a hierarchical knowledge graph with direct references back to the original PDF pages.

**Core Objective:** Transform traditional linear PDF documents into structured, interactive, and easily explorable knowledge.

## 2. Problem Statement
Traditional PDF documents store information linearly, making large documents (hundreds of pages) hard to navigate and revise. Users struggle with:
- Finding specific topics in large PDFs.
- Understanding relationships between topics and subtopics.
- Organizing information into structured notes.
- Revising large study materials efficiently.
- Identifying relevant information without reading the entire document.

## 3. Core Principle: Document-Only Knowledge Generation
- **No external information:** Generated notes and graphs must come strictly from the uploaded PDF.
- **Source references:** Every topic/node must link back to exact PDF page numbers and snippets.
- **Original PDF accessibility:** Users must be able to view the corresponding original PDF content.
- **Meaning preservation:** AI-generated structure must accurately preserve the document's meaning.

## 4. Core Modules & Requirements
1. **User & Document Management:** Registration/login (JWT), PDF upload & validation, document listing, processing status, and history.
2. **PDF Processing Engine:** Page-wise text extraction, OCR for scanned PDFs, text cleaning & chunking, and preserving page references.
3. **AI Knowledge Extraction:** Identify main topics, subtopics, concepts, keywords, and relationships strictly grounded in the document.
4. **Interactive Knowledge Graph:** Hierarchical graph visualization with expand/collapse nodes, zoom, pan, and connected concepts.
5. **Knowledge Explorer:** Detailed notes for selected nodes, subtopic/concept navigation, original PDF page references, PDF content viewer, and in-document topic search.
