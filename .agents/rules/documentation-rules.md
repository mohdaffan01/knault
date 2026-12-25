# Documentation Rules

## Folder Structure Rule
- Keep topic-based numbered docs inside `docs/` (`architecture/`, `api/`, `setup/`, `config/`, `testing/`, `troubleshooting/`), indexed in `docs/README.md`.
- Prefer compact Markdown tables with source paths and `Last checked` dates over long prose.

## Keep Docs Synced With Code Changes
Whenever code changes affect contracts, behavior, or tooling, update the matching row in the same task:
- **API routes:** Update `docs/api/01-endpoints.md`.
- **Architecture, stores, or RAG pipeline:** Update `docs/architecture/01-overview.md`.
- **Environment variables:** Update `docs/config/01-env-variables.md`.
- **Setup or run commands:** Update `docs/setup/01-getting-started.md`.
- **Tests:** Update `docs/testing/01-running-tests.md`.
- **Known bugs or workarounds:** Update `docs/troubleshooting/01-common-issues.md`.
- **Notable releases/changes:** Update `docs/CHANGELOG.md`.
