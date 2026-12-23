# Bug Fixing Workflow

1. **Reproduce & Locate:** Identify the failing module (`apps/api`, `apps/web`, `packages/shared`, or BullMQ worker) and reproduce the error.
2. **Check Context:** Review relevant docs (`docs/02_Architecture/APP_FLOW.md`, `docs/04_Technical/DATABASE_SCHEMA.md`) to confirm expected behavior.
3. **Minimal Fix:** Fix the root cause cleanly without breaking existing contracts or `Document-Only` grounding guarantees.
4. **Verify:** Run `pnpm -r build` and test the affected flow end-to-end.
5. **Update State:** If the fix changes behavior or schema, update the relevant `docs/` file and `docs/06_Project_Management/PROJECT_STATUS.md`.
