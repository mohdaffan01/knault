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

## How It Works

<p align="center">
  <img src="./docs/screenshots/how-knault-works.svg" alt="How knault Works — High-Level Design diagram" width="100%" />
</p>

1. **Upload Files:** Add PDF, DOCX, PPTX, Markdown, or TXT files into a subject folder (**Vault**).
2. **Extract & Chunk:** Text is parsed locally while keeping exact page numbers intact.
3. **Build Tree:** Groq, Gemini AI, or the offline heading parser organizes topics into a hierarchical mind-map.
4. **Local Storage:** Chunks, graphs, sticky notes, and progress stay saved locally on your device.
5. **Study & Export:** Explore the graph, search chunks, track read status, generate Markdown notes (`.md`), or export the graph as `.html` / `.png`.

---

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

## Contributing

Want to run **knault** locally, build the Electron desktop app, run tests, or submit a pull request? See [CONTRIBUTING.md](./CONTRIBUTING.md) for full setup and contribution guidelines.
