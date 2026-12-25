# 01 — Getting Started

*Last checked: 2026-12-25*

## Prerequisites

| Requirement | Version / Note |
| --- | --- |
| Node.js | 20+ |
| pnpm | `12.30.1` (`corepack enable`) |
| AI API Key (optional) | Free Groq (`gsk_...`) or Google Gemini key; offline fallback works without one |

## Run Modes

| Mode | Command | URL / Output |
| --- | --- | --- |
| Install deps | `pnpm install` | Installs all workspace packages |
| Web dev (API) | `pnpm dev:api` | `http://localhost:5000` |
| Web dev (UI) | `pnpm dev:web` | `http://localhost:5173` |
| Docker | `docker compose up --build` | Web: `http://localhost:8080`, API: `http://localhost:5000` |
| Electron dev | `pnpm dev:desktop` | Builds web + API, then launches Electron |
| Windows installer | `pnpm build:desktop` | `apps/desktop/release/knault Setup 1.0.0.exe` |

> Never commit `.env` or `apps/api/.env`. See [../config/01-env-variables.md](../config/01-env-variables.md).
