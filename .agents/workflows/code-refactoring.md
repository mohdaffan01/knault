# Code Refactoring Workflow

1. **Identify Scope:** Confirm which module or shared helper needs refactoring and check all callers across `apps/api` and `apps/web`.
2. **Preserve Contracts:** Keep `@knowledge-vault/shared` types and API response shapes backward-compatible unless intentionally updating both client and server.
3. **Simplify & Deduplicate:** Extract shared helpers, keep functions small, and remove dead code.
4. **Verify:** Run `pnpm -r build` and confirm no TypeScript or runtime regressions.
5. **Sync Docs:** Update `docs/` if module structure or architecture changed.
