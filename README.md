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
    <img src="https://img.shields.io/badge/Windows-.exe-6366f1?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows" />
  </a>
  <a href="https://github.com/mohdaffan01/knault/releases/latest">
    <img src="https://img.shields.io/badge/macOS-.dmg_%7C_.zip-6366f1?style=for-the-badge&logo=apple&logoColor=white" alt="Download for macOS" />
  </a>
  <a href="https://github.com/mohdaffan01/knault/releases/latest">
    <img src="https://img.shields.io/badge/Linux-.AppImage_%7C_.deb-6366f1?style=for-the-badge&logo=linux&logoColor=white" alt="Download for Linux" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/mohdaffan01/knault/releases/latest">
    <img src="https://img.shields.io/github/v/release/mohdaffan01/knault?style=for-the-badge&label=Latest%20Release&color=6366f1&logo=github&logoColor=white" alt="Latest release" />
  </a>
  &nbsp;
  <a href="https://github.com/mohdaffan01/knault/releases/latest">
    <img src="https://img.shields.io/badge/⬇%20Download%20Now-6366f1?style=for-the-badge&logo=download&logoColor=white" alt="Download now" />
  </a>
</p>

<p align="center">
<a href="https://github.com/mohdaffan01/knault/actions/workflows/ci.yml">
<img src="https://img.shields.io/github/actions/workflow/status/mohdaffan01/knault/ci.yml?style=for-the-badge&label=CI" alt="CI status"/>
</a>
<a href="./LICENSE">
<img src="https://img.shields.io/badge/License-MIT-212730?style=for-the-badge" alt="MIT License" />
</a>
</p>

<p align="center">
  <sub>Cross-platform desktop builds are generated via GitHub Actions (<code>.github/workflows/release.yml</code>).<br/>
  <strong>macOS (unsigned):</strong> if Gatekeeper blocks first launch, right-click → <em>Open</em> or run <code>xattr -cr /Applications/knault.app</code>. &nbsp;•&nbsp; <strong>Linux AppImage:</strong> run <code>chmod +x knault-*.AppImage</code>.</sub>
</p>

---

## Overview

**knault** (Knowledge Vault) is a local-first, document-grounded knowledge management system that turns raw study materials into clean, hierarchical, interactive mind-map graphs. Instead of burying your PDFs inside endless chat threads or forcing you to build mind-maps manually, **knault** automatically structures every topic into a visual tree — keeping every note, summary, and page reference strictly grounded in your uploaded files.

Whether you are studying a 200-page textbook, organizing lecture slides, or building a personal revision vault, **knault** brings your entire workflow into one distraction-free workspace across **Web**, **Docker**, and **Electron Desktop**.

<p align="center">
  <img src="./assets/knault-demo.gif" alt="knault 10-second product demo" width="100%" />
</p>

### What Knault?

 **Auto Mind-Map + Verbatim Source**
   - *ChatPDF / NotebookLM* offer chat boxes without a full visual structure.
   - *MindNode / XMind* require building mind-maps manually.
   - **knault** automatically builds a multi-level topic tree from PDF, DOCX, PPTX, Markdown, and TXT files — clicking any node opens its exact source page side by side.

 **Zero Database, Zero Cloud Lock-In (Local-First)**
   - No MongoDB, Postgres, cloud account, or separate backend to launch.
   - The Electron desktop app runs an embedded single-file local API (`server.cjs`) out of the box — install, open, and start studying. All files, graphs, sticky notes, and progress stay on your PC.

 **Works With or Without AI (No Forced Subscription)**
   - Supports your own **Groq** (free, 3-model rotation) and **Google Gemini** API keys under **Settings → API Key** — add, switch, or remove anytime.
   - Includes an offline heading parser fallback and **Direct (No AI · Instant)** note mode so everything works even without an API key or internet.

 **Standalone Offline `.html` Export**
   - Most tools only export static PDFs or flat images.
   - **knault** exports a self-contained, interactive `.html` mind-map that opens in any browser with expand/collapse branches and theme switching (no app or internet required), plus high-resolution `.png`.

 **All-in-One Study Workflow (No Context Switching)**
   - Interactive mind-map with smart chunk search (auto-expands matching branches)
   - Grounded PDF page reader (`← Prev` / `Next →`)
   - Color-coded per-node **Sticky Notes** with inline popover & count badge
   - Cascading **Read** progress tracking (parent ↔ child sync)
   - One-click **Make Notes** (`Short`, `Medium`, `Detailed`, or `Direct` `.md`)
   - Keyboard shortcuts (`Ctrl + L`, `Ctrl + R`, `Ctrl + ,`, `Ctrl + U`)

## How It Works

<p align="center">
  <img src="./assets/how-knault-works.svg" alt="How knault Works — High-Level Design diagram" width="100%" />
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
  <img src="./assets/graph-explorer.jpg" alt="Interactive Knowledge Graph and PDF Page Reader" width="100%" />
</p>

Explore your uploaded documents as a structured, left-to-right mind-map alongside the original source pages:

- **Color-Coded Hierarchy:** Multi-level topic tree with smooth curved edges, expand/collapse pills (`+N`), zoom/pan controls, and a live minimap.
- **Smart Search:** Search across document chunks and automatically expand every branch containing matching topics.
- **Verbatim Page Reader:** Jump directly to the exact PDF page for any selected node using the **Pages** tab (`← Prev` / `Next →`), or switch to **Notes** and **Summary** views.
- **Export Anywhere:** Download the graph as an interactive offline `.html` mind-map or a high-resolution `.png` image from the button below Search.

### 2. Dark Mode & Graph Export (HTML & PNG)

<p align="center">
  <img src="./assets/graph-export-dark.jpg" alt="Dark theme Knowledge Graph with Download HTML and Download PNG export menu" width="100%" />
</p>

Switch to the sleek **Dark Mode** and export any Knowledge Graph directly from the download button below **Search**:

- **Download HTML:** Exports a standalone, interactive offline mind-map (`.html`) that opens in any browser with expand/collapse branches, theme switching, and node details — no internet or app required.
- **Download PNG:** Captures a crisp, high-resolution `.png` image of the graph ready for presentations, revision sheets, or sharing with classmates.
- **Seamless Dark Theme:** Muted slate-blue palette with matching dark scrollbars and synced desktop window controls for comfortable late-night study sessions.

### 3. Per-Node Sticky Notes

<p align="center">
  <img src="./assets/sticky-notes.jpg" alt="Color-coded per-node Sticky Notes popover and right sidebar editor" width="100%" />
</p>

Capture quick definitions, exam tips, formulas, and personal reminders directly on any Knowledge Graph node:

- **Inline Popover & Badge:** Every node with notes shows a live count badge — click it to pop open all attached sticky notes right next to the node without leaving the graph.
- **5 Color Categories:** Organize notes visually with five color swatches (amber, green, blue, pink, and purple) and switch colors anytime.
- **Fast Capture & Management:** Add notes quickly from the **Sticky** tab using `Ctrl + Enter`, with built-in timestamps plus one-click **Edit** and **Delete** controls.
- **Persistent Per Folder:** All sticky notes are saved locally and stay synced with their exact topic node across sessions.

### 4. Read Progress Tracking & Study Workspace

<p align="center">
  <img src="./assets/graph-read-tracking.jpg" alt="Read progress tracking on Knowledge Graph nodes" width="100%" />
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

Before opening a pull request, please ⭐ **Star** the repository on GitHub. Want to run **knault** locally, build the Electron desktop app, run tests, or submit a pull request? See [CONTRIBUTING.md](./CONTRIBUTING.md) for full setup and contribution guidelines.


## License 

This project is licensed under the [MIT License](./LICENSE).