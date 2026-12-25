# Feature Development Workflow

1. **Check Context:** Review `AGENTS.md`, `docs/architecture/01-overview.md`, and `docs/api/01-endpoints.md`.
2. **Update Shared Types First:** Add or update types in `packages/shared/src/index.ts` and rebuild `@knowledge-vault/shared`.
3. **Implement Backend (`apps/api`):** Add store/service logic and Express route in `src/modules/<feature>/` (or RAG changes in `src/rag/`).
4. **Implement Frontend (`apps/web`):** Build UI components and API integration in `src/features/<feature>/`.
5. **Verify:** Run `pnpm test` and `pnpm build` (plus targeted manual checks where applicable).
6. **Update Docs:** Update the matching row(s) in `docs/` and `docs/CHANGELOG.md`.
