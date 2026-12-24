<p align="center">
  <img src="./apps/desktop/build/icon.png" alt="knault logo" width="88" />
</p>

<h1 align="center">knault</h1>

<p align="center">
  <strong>Turn PDFs, Markdown, Word, and Slides into interactive Knowledge Graphs &amp; structured study notes.</strong>
</p>

<p align="center">
  Web App • Electron Desktop App • Docker Ready • Local-First RAG
</p>

<p align="center">
  <a href="https://github.com/mohdaffan01/knault/releases/latest">
    <img src="https://img.shields.io/badge/Download_for_Windows-v1.0.0_(.exe)-212730?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows" />
  </a>
</p>

---

## Overview

**knault** (Knowledge Vault) is a document-grounded knowledge management system that transforms study materials into clean, hierarchical, interactive mind-map graphs. Every note and summary stays strictly grounded in your uploaded files — with full verbatim page references, sticky notes, read progress tracking, and instant export.

## Inside knault

### 1. Interactive Knowledge Graph & Grounded PDF Reader

<p align="center">
  <img src="./docs/screenshots/graph-explorer.jpg" alt="Interactive Knowledge Graph and PDF Page Reader" width="100%" />
</p>

Explore your uploaded documents as a structured, left-to-right mind-map alongside the original source pages:

- **Color-Coded Hierarchy:** Multi-level topic tree with smooth curved edges, expand/collapse pills (`+N`), zoom/pan controls, and a live minimap.
- **Smart Search:** Search across document chunks and automatically expand every branch containing matching topics.
- **Verbatim Page Reader:** Jump directly to the exact PDF page for any selected node using the **Pages** tab (`← Prev` / `Next →`), or switch to **Notes** and **Summary** views.
- **Export Anywhere:** Download the graph as an interactive offline `.html` mind-map or a high-resolution `.png` image from the button below Search.

### 2. Dark Mode & Graph Export (HTML & PNG)

<p align="center">
  <img src="./docs/screenshots/graph-export-dark.jpg" alt="Dark theme Knowledge Graph with Download HTML and Download PNG export menu" width="100%" />
</p>

Switch to the sleek **Dark Mode** and export any Knowledge Graph directly from the download button below **Search**:

- **Download HTML:** Exports a standalone, interactive offline mind-map (`.html`) that opens in any browser with expand/collapse branches, theme switching, and node details — no internet or app required.
- **Download PNG:** Captures a crisp, high-resolution `.png` image of the graph ready for presentations, revision sheets, or sharing with classmates.
- **Seamless Dark Theme:** Muted slate-blue palette with matching dark scrollbars and synced desktop window controls for comfortable late-night study sessions.

### 3. Per-Node Sticky Notes

<p align="center">
  <img src="./docs/screenshots/sticky-notes.jpg" alt="Color-coded per-node Sticky Notes popover and right sidebar editor" width="100%" />
</p>

Capture quick definitions, exam tips, formulas, and personal reminders directly on any Knowledge Graph node:

- **Inline Popover & Badge:** Every node with notes shows a live count badge — click it to pop open all attached sticky notes right next to the node without leaving the graph.
- **5 Color Categories:** Organize notes visually with five color swatches (amber, green, blue, pink, and purple) and switch colors anytime.
- **Fast Capture & Management:** Add notes quickly from the **Sticky** tab using `Ctrl + Enter`, with built-in timestamps plus one-click **Edit** and **Delete** controls.
- **Persistent Per Folder:** All sticky notes are saved locally and stay synced with their exact topic node across sessions.

### 4. Read Progress Tracking & Study Workspace

<p align="center">
  <img src="./docs/screenshots/graph-read-tracking.jpg" alt="Read progress tracking on Knowledge Graph nodes" width="100%" />
</p>

Track what you have already studied and turn any topic into reusable notes without leaving the graph:

- **Cascading Read Status:** Click **Mark Read** (turns into green **✓ Read**) on any node to track completion. Progress persists automatically per folder and cascades between parent topics and their sub-topics.
- **One-Click `Make Notes`:** Generate structured Markdown notes for the selected topic in **Short**, **Medium**, **Detailed**, or **Direct (No AI · Instant)** mode.
- **Sticky Notes & Shortcuts:** Attach color-coded sticky notes to any node, and toggle the sidebars instantly with `Ctrl + L` (left) and `Ctrl + R` (right).

---

## Key Features

- **Multi-Format Upload:** Supports `.pdf`, `.md`, `.markdown`, `.txt`, `.docx`, and `.pptx` grouped into subject folders (**Vault**).
- **Interactive Knowledge Graph:** Left-to-right mind-map powered by React Flow with level-wise colors, curved edges, expand/collapse branches, zoom/pan, and minimap.
- **Dual AI Provider Support (Optional):**
  - **Groq (Free & Fast):** 3-model rotation pool (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`) with automatic `429` retry.
  - **Google Gemini:** `gemini-3.5-flash-lite` default for large PDFs.
  - **Offline Heading Parser Fallback:** Works without any API key or internet.
- **Live Quota / Rate-Limit Indicators:** Shows clear warnings in the top banner, sidebar **Settings** badge, and **Settings → API Key** modal when a provider hits its quota.
- **Smart Search:** Searches RAG chunks and automatically expands every matching branch on the graph.
- **Make Notes & Export:** Generate `Short`, `Medium`, `Detailed`, or **`Direct` (No AI · Instant)** Markdown notes, plus download the graph as an interactive offline **`.html`** mind-map or high-resolution **`.png`**.
- **Per-Node Sticky Notes & Progress Tracking:** Attach colored sticky notes and mark nodes read (cascades between parents and children).
- **Light & Dark Themes:** Soft off-white Light theme and muted slate-blue Dark theme (with matching Electron title bar overlay and dark scrollbars).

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
├── docs/               # Project documentation & tasks
├── tests/              # Automated Node.js test suite (offline, zero AI calls)
├── Dockerfile.api
├── Dockerfile.web
└── docker-compose.yml
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **pnpm** (`corepack enable`)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment (Optional)

Copy or create `apps/api/.env`:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
VECTOR_STORE=local
```

> You can also add, switch, or remove your **Groq** / **Gemini** API keys directly inside the app under **Settings → API Key**.

---

## Running the App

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

Output installer: `apps/desktop/release/knault Setup 1.0.0.exe` (your local `.env` and `data/` are excluded automatically).

---

## Running Tests

```bash
pnpm test
```

All tests run completely offline without making any AI API calls.

## Build All Workspaces

```bash
pnpm --filter @knowledge-vault/shared build
pnpm --filter @knowledge-vault/api build
pnpm --filter @knowledge-vault/web build
```
