# Coding Standards

## TypeScript & Monorepo Conventions
- Use strict TypeScript across `apps/api`, `apps/web`, and `packages/shared`. Avoid `any`; use explicit types or `unknown` with validation.
- Place shared DTOs, enums/unions (`DocumentStatus`, `KnowledgeNode`, `KnowledgeEdge`, `PageReference`), and API contracts in `packages/shared` so both `api` and `web` stay in sync.
- Keep functions small, single-purpose, and use early returns to avoid deep nesting.
- Never duplicate logic across modules; extract shared helpers.

## Backend (`apps/api`)
- Organize code by feature module under `src/modules/` (`auth`, `documents`, `pdf`, `ai`, `vector`, `graph`).
- Keep route handlers thin: validate input, call service/module logic, and return structured JSON responses.
- Centralize error handling in `src/middleware/` and never leak internal stack traces or secrets in API responses.
- Heavy work (PDF extraction, Tesseract OCR, Qdrant indexing, Gemini extraction) must run asynchronously in `src/workers/` via BullMQ, never blocking HTTP request threads.

## Frontend (`apps/web`)
- Organize features under `src/features/` (`auth`, `documents`, `graph`, `explorer`).
- Use Tailwind CSS utility classes consistently and keep React Flow graph state clean and predictable.
- Always handle loading, empty, and error states explicitly in UI components.
