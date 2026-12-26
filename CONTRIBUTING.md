# Contributing to knault

Thank you for your interest in contributing to **knault** (Knowledge Vault)! Every bug report, idea, documentation improvement, and pull request is welcome.

---

## Project Structure

```text
knowledge-vault/
├── apps/
│   ├── api/            # Express + TypeScript backend, RAG pipeline, AI clients & file-based stores
│   ├── web/            # React + TypeScript + Tailwind + React Flow frontend
│   └── desktop/        # Electron wrapper (auto-starts single-file embedded API, skips web auth)
├── packages/
│   └── shared/         # Shared TypeScript types
├── docker/             # Nginx config for Docker web container
├── assets/             # README screenshots & HLD workflow diagram
├── docs/               # Topic-based project documentation
├── .github/workflows/  # CI workflow (build, typecheck, and Vitest on push/PR)
├── Dockerfile.api
├── Dockerfile.web
└── docker-compose.yml
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **pnpm** (`corepack enable`)

### 1. Fork & Clone

```bash
git clone https://github.com/mohdaffan01/knault.git
cd knault
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment (Optional)

Create `apps/api/.env` if you want to test AI features:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
VECTOR_STORE=local
```

> **Note:** Never commit `.env` files or API keys. You can also add, switch, or remove **Groq** / **Gemini** keys inside the app under **Settings → API Key**.

---

## Running the App Locally

### Option A — Web Development Mode (2 Terminals)

```bash
# Terminal 1: Backend API (http://localhost:5000)
pnpm dev:api

# Terminal 2: Frontend Web (http://localhost:5173)
pnpm dev:web
```

### Option B — Docker (Web + API)

```bash
docker compose up --build
```

- **Web UI:** `http://localhost:8080`
- **API:** `http://localhost:5000`
- Persistent data is stored in the `api_data` Docker volume.

### Option C — Electron Desktop App

```bash
# Run locally in Electron
pnpm dev:desktop

# Build standalone Windows installer (.exe)
pnpm build:desktop
```

Output installer: `apps/desktop/release/knault Setup 1.0.0.exe` (local `.env` and `data/` are excluded automatically).

---

## Testing & Building

### Run Offline Tests

```bash
pnpm test
```

All tests run completely offline without making any AI API calls.

### Build All Workspaces

```bash
pnpm --filter @knowledge-vault/shared build
pnpm --filter @knowledge-vault/api build
pnpm --filter @knowledge-vault/web build
```

---

## How to Submit a Pull Request

1. **Create a branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
   Use prefixes like `feat/`, `fix/`, `docs/`, or `chore/`.
2. **Keep changes focused** and follow the existing TypeScript, React, and Tailwind conventions.
3. **Verify your changes** by running `pnpm test` and building the affected workspaces.
4. **Commit with a clear message**, for example:
   ```bash
   git commit -m "feat: add keyboard shortcut hint on sidebar toggle"
   ```
5. **Push your branch** and open a Pull Request against `main` describing what changed and why (attach screenshots for UI updates).

## Reporting Bugs & Feature Requests

- Open an issue on GitHub with clear steps to reproduce, expected vs. actual behavior, and whether it occurred on **Web**, **Docker**, or **Electron Desktop**.
- Include screenshots or error logs (with any API keys removed).
