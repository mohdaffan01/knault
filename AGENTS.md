# AGENTS.md — knault (Knowledge Vault)

Compact repository rules for fast, low-token AI-assisted development.

## Folder Map

| Path | Layer | Responsibility |
| --- | --- | --- |
| `packages/shared/src/` | Shared contracts | TypeScript types shared by API, web, and desktop (`index.ts`) |
| `apps/api/src/config/` | API config | Environment loading and defaults (`env.ts`) |
| `apps/api/src/modules/` | API features | Express routers & file stores: `documents/`, `graph/`, `notes/`, `settings/` |
| `apps/api/src/rag/` | API RAG engine | Extraction, chunking, embeddings, local/Chroma vector stores, AI clients (`groqClient.ts`, `geminiHierarchy.ts`), fallback parser |
| `apps/web/src/components/` | Web UI chrome | `Navbar`, `Sidebar`, `SettingsModal`, `ConfirmDeleteModal`, `Logo` |
| `apps/web/src/features/` | Web features | Feature folders: `auth/`, `documents/`, `graph/`, `notes/` |
| `apps/web/src/hooks/` | Web state | Shared app state hook (`useVaultState.ts`) |
| `apps/web/src/layouts/` | Web layout | App shell & global keyboard shortcuts (`AppLayout.tsx`) |
| `apps/web/src/lib/` | Web helpers | API client (`api.ts`), formatting (`format.ts`), shortcuts (`shortcuts.ts`) |
| `apps/web/src/styles/` | Web styles | Tailwind theme, light/dark variables, React Flow overrides |
| `apps/desktop/` | Desktop wrapper | Electron main/preload scripts and esbuild single-file API bundler (`bundle-api.mjs`) |
| `docker/` | Containers | Nginx config for `Dockerfile.web` (`Dockerfile.api` & `docker-compose.yml` at root) |
| `apps/api/src/__tests__/` | API & RAG tests | Vitest suite covering RAG pipeline, helpers, stores, HTTP routes, and integration flows |
| `apps/web/src/**/*.test.*` | Web tests | Co-located Vitest + jsdom unit tests (no Testing Library) |
| `assets/` | README media | Product tour screenshots and HLD workflow diagram (`how-knault-works.svg`) |
| `docs/` | Documentation | Topic-based numbered docs with compact Markdown tables |

## Build & Test Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev:api` | Start Express API dev server (`http://localhost:5000`) |
| `pnpm dev:web` | Start Vite web dev server (`http://localhost:5173`) |
| `pnpm dev:desktop` | Build web + API and launch Electron locally |
| `pnpm test` | Run all Vitest unit & integration tests across `api` and `web` (zero AI calls) |
| `pnpm build` | Build all workspaces (`shared`, `api`, `web`) |
| `pnpm --filter @knowledge-vault/web build` | Type-check and build web frontend only |
| `pnpm --filter @knowledge-vault/api build` | Build API backend only |
| `pnpm build:desktop` | Build shared + API + web, bundle `server.cjs`, and package Windows `.exe` |

## Search & Read Rule (Low-Token)

- **Prefer `git grep -n "<symbol>"` and `git ls-files`** over directory walks (skips `node_modules/`, `dist/`, `data/`, `release/`).
- **Read targeted line ranges** instead of loading entire large files (e.g., `KnowledgeGraphView.tsx`, `documents/routes.ts`).
- Never print or commit secrets from `.env` or `apps/api/.env`.

## Code Comment Rule

- Explain **why**, not **what**: document non-obvious invariants, API limits, platform quirks, or workarounds.
- Reference issue/PR numbers (e.g., `#12`) when a rule prevents a past bug.

## Commit Convention (Conventional Commits)

Format: `<type>(<scope>): <short imperative subject>`

| Type | When to use |
| --- | --- |
| `feat` | New user-facing feature |
| `fix` | Bug fix |
| `docs` | Documentation or `AGENTS.md` updates |
| `refactor` | Code restructure without behavior change |
| `test` | Add or update unit tests |
| `chore` | Build, config, dependency, or cleanup work |

## Documentation Rule

- Update the matching row in `docs/` whenever adding/changing API endpoints, env vars, scripts, or test files.
- Prefer compact Markdown tables with source paths and `Last checked` dates over long prose.
