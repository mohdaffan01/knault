# Documentation Rules

## Folder Structure Rule
- Every markdown file in `docs/` MUST live inside a categorized numbered folder (e.g., `docs/01_Product/`, `docs/02_Architecture/`, `docs/03_Design/`, `docs/04_Technical/`, `docs/05_Development/`, `docs/06_Project_Management/`). Do not place loose `.md` files directly in `docs/`.

## Keep Docs Synced With Code Changes
Whenever a feature, schema, flow, or architecture decision changes in code, update the corresponding documentation in the same task:
- **Database/Vector/Queue changes:** Update `docs/04_Technical/DATABASE_SCHEMA.md`.
- **User journey or pipeline changes:** Update `docs/02_Architecture/APP_FLOW.md`.
- **Tech stack or system changes:** Update `docs/02_Architecture/TRD.md`.
- **UI/UX layout changes:** Update `docs/03_Design/UI_UX.md`.
- **Task progress & milestones:** Update `docs/06_Project_Management/PROJECT_STATUS.md` and `docs/05_Development/IMPLEMENTATION_PLAN.md` after completing each phase or feature.
