# Bug Fixing Workflow

1. **Reproduce & Locate:** Identify the failing module (`apps/api`, `apps/web`, `apps/desktop`, or `packages/shared`) and reproduce the error.
2. **Check Context:** Review `docs/architecture/01-overview.md` and `docs/api/01-endpoints.md` (or `docs/troubleshooting/01-common-issues.md`) to confirm expected behavior.
3. **Minimal Fix:** Fix the root cause cleanly without breaking existing contracts or document-only grounding guarantees.
4. **Verify:** Run `pnpm test` and build the affected workspace (`pnpm --filter @knowledge-vault/<pkg> build`).
5. **Update Docs:** If the fix changes behavior or adds a workaround, update the matching row in `docs/` (and `docs/troubleshooting/01-common-issues.md` if relevant).
