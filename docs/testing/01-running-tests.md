# 01 — Running Tests

All unit tests run offline via Node's built-in test runner (`node --test tests/*.test.mjs`) with zero AI API calls.

*Last checked: 2026-12-25*

## Command

```bash
pnpm test
```

## Test Suite Map

| Test File | Tests | Covers |
| --- | --- | --- |
| `tests/chunker.test.mjs` | 2 | Metadata preservation and empty-page skipping |
| `tests/embedder.test.mjs` | 2 | Deterministic L2-normalized local hash embeddings |
| `tests/extractor.test.mjs` | 5 | Supported extensions, Markdown/TXT/PPTX parsing, legacy `.ppt` rejection |
| `tests/hierarchy.test.mjs` | 2 | Multi-level heading graph and sibling grouping fallback |
| `tests/notes.test.mjs` | 2 | Filename slugify and offline Markdown note generation |
| `tests/ragPipeline.test.mjs` | 1 | End-to-end offline document pipeline (zero AI calls) |
| `tests/vectorStore.test.mjs` | 1 | Local vector upsert, search, persistence, and delete |

**Latest verified run:** `15/15 passing` (~1.5s, 2026-12-25).
