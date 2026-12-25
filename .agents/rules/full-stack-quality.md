# Full-Stack Quality Rule

Apply this rule when working on backend (Node/TS + Express), frontend (React + Electron), HTTP API, security, AI/LLM safety, data import/export, testing, performance, observability, delivery/configuration, or utility/library code.

## Review Mode

- Audits and reviews are read-only.
- Do not edit code, configs, docs, generated files, or lockfiles unless the user explicitly asks for implementation or document generation.
- Include evidence for findings: file path, line or symbol when available, observed behavior, impact, recommendation, and validation.

## Output

- Markdown for human review reports, ADRs, and implementation plans.
- JSON for structured findings.
- YAML only when required by an existing project/tool or requested by the user.

## Standards

- Backend: thin Express handlers, modular services/RAG helpers, clear file-store boundaries, KISS, DRY, dead-code removal.
- Frontend: UI consistency, accessibility, responsive behavior, keyboard shortcuts, and clean React state placement.
- HTTP API: correct methods, resource URLs, status codes, validation, error envelopes.
- Security & AI safety: secrets handling, upload validation, path safety, dependency risk, grounded prompts, offline fallbacks.
- Utilities: duplicate helpers, needless wrappers, library reuse, dead exports.
- Testing, performance, observability, and delivery/configuration (Docker + Electron): check when relevant.
