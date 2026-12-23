# 4. UI & UX Design

## Design Philosophy
- **Clean, focused study workspace:** Supports both **Dark** (`slate-950` / `slate-900`) and **Light** (`slate-50` / `white`) themes with a toggle button in the top navbar, persisted in `localStorage`.
- **Zero dead-ends:** Every graph node connects back to its explanation and original PDF page reference.

## Key Screens & Layouts

### 1. Auth Pages (`/login`, `/register`)
- Centered card layout with email/password inputs, validation feedback, and JWT session persistence.

### 2. Notes Vault Dashboard (`/`)
A sidebar + main content layout:
- **Left Sidebar:**
  - **Logo:** `KV` badge + Knowledge Vault brand mark.
  - **Notes:** Opens the subject folders grid/view with folder count badge.
  - **Upload notes (pdf):** Opens a centered modal window to upload one or multiple PDFs.
- **Main Notes Area:**
  - Displays **Subject Folders** (each folder groups multiple related PDFs of one subject together for unified AI knowledge extraction).
  - Clicking a folder opens its contents: list of PDFs, file sizes, upload dates, status badges, **+ Add PDFs**, and delete controls.
- **Centered Upload Modal (`UploadModal`):**
  - **Step 1 — Subject Folder:** Pick an existing folder or create a new folder inline (`name` + optional `description`).
  - **Step 2 — Add PDF Files:** Drag-and-drop / browse dropzone supporting **multiple PDFs** with `.pdf` validation, queued file list, and remove buttons.

### 3. Knowledge Workspace (`/documents/:id` & Graph View)
A full-width split-pane workspace (zero horizontal clipping):
- **Top Toolbar:** Back button, node count / max depth / source (`Gemini AI` or `Heading Parser`) / total pages stats, **`Rebuild Tree`**, **`Expand All`**, **`Collapse`**, and vector chunk **Search** input.
- **Main Canvas (Left/Center — React Flow Left-to-Right Tree):**
  - Custom `TreeNode` boxes scaling subtly by depth (`Subject L0` → `Unit L1` → `Topic L2` → `Subtopic L3` → `Concept L4/L5+`).
  - Target handle on Left edge, Source handle on Right edge, straight fanning arrows with arrowheads.
  - Starts cleanly collapsed at L1 (`5–10` units visible) with `+N / −` branch toggle pills.
- **Knowledge Explorer Panel (Right Sidebar, `370–420px`, expandable to `Wide` Reader):**
  - **Header:** Level badge, clickable `Pages X–Y` pill, node title, breadcrumb trail, and `⤢ Wide` / `⤡ Fit` reader toggle.
  - **Sub-topic Jump Chips:** Click any direct child sub-topic to drill straight into it on both canvas and reader.
  - **3 Tabs:**
    1. **`Full PDF Notes` *(default)*:** Complete verbatim PDF content rendered via `FormattedPdfContent` (converts PDF private-use square glyphs like `U+F0B7` into clean bullets, reflows broken wrapped lines into smooth paragraphs, bolds lead-in terms before `:`, styles headings, numbered lists, SQL/code blocks, and page dividers — with a `Formatted / Raw` toggle).
    2. **`Summary`:** Document-only summary, keywords, and clickable PDF page references.
    3. **`Browse Pages`:** Flip directly through EVERY single raw page (`1 .. N`) of the source PDF.
