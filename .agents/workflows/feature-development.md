# Feature Development Workflow

1. **Align with Plan & Specs:** Check `docs/05_Development/IMPLEMENTATION_PLAN.md`, `docs/01_Product/PRD.md`, and `docs/04_Technical/DATABASE_SCHEMA.md`.
2. **Update Shared Types First:** Add or update types in `packages/shared/src/index.ts` and rebuild `@knowledge-vault/shared`.
3. **Implement Backend (`apps/api`):** Add schema/model, service logic, BullMQ worker (if async), and Express route in `src/modules/<feature>/`.
4. **Implement Frontend (`apps/web`):** Build UI components and API integration in `src/features/<feature>/`.
5. **Verify:** Run `pnpm -r build` and test the feature end-to-end (including document-only grounding & page references where applicable).
6. **Update Docs:** Update `docs/06_Project_Management/PROJECT_STATUS.md` and any affected architecture/schema/UI docs.
