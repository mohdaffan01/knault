# Upcoming Tasks — knault (Knowledge Vault)

> **Created:** 2026-12-22

## Pending Tasks

- [x] **Add Groq API Support (`console.groq.com` — Free Tier)**
  - Create a free Groq API key (`gsk_...`) at https://console.groq.com/
  - Use model `llama-3.3-70b-versatile` via `https://api.groq.com/openai/v1/chat/completions`
  - Add **Gemini | Groq** provider switcher in **Settings → API Key** (with `Save API Key` + `Remove API Key`)
  - Support `GROQ_API_KEY` & `AI_PROVIDER=groq` in `apps/api/.env`
  - Route Knowledge Graph extraction (`Pass 1` / `Pass 2` / Incremental Merge) and **Make Notes** through Groq when active
  - [x] Rebuild desktop single-file API bundle (`node apps/desktop/bundle-api.mjs`)
  - [ ] Rebuild Windows installer (`pnpm build:desktop`) when ready
