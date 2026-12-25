# 01 — API Endpoints

All routes are mounted under `/api` in `apps/api/src/index.ts`.

*Last checked: 2026-12-25*

| Method | Path | Purpose | Source |
| --- | --- | --- | --- |
| `GET` | `/api/health` | API health and runtime status | `apps/api/src/modules/documents/routes.ts:60` |
| `GET` | `/api/folders` | List all subject folders in the vault | `apps/api/src/modules/documents/routes.ts:70` |
| `POST` | `/api/folders` | Create a subject folder | `apps/api/src/modules/documents/routes.ts:74` |
| `DELETE` | `/api/folders/:folderId` | Delete a folder and its documents/vectors | `apps/api/src/modules/documents/routes.ts:84` |
| `POST` | `/api/folders/:folderId/documents` | Upload, parse, chunk, embed, and merge/build graph | `apps/api/src/modules/documents/routes.ts:100` |
| `DELETE` | `/api/folders/:folderId/documents/:documentId` | Delete a single document from a folder | `apps/api/src/modules/documents/routes.ts:296` |
| `GET` | `/api/folders/:folderId/graph` | Fetch folder knowledge graph | `apps/api/src/modules/documents/routes.ts:318` |
| `GET` | `/api/folders/:folderId/nodes/:nodeId/content` | Fetch grounded content & summary for a node | `apps/api/src/modules/documents/routes.ts:329` |
| `GET` | `/api/documents/:documentId/pages/:pageNumber` | Fetch verbatim extracted page text | `apps/api/src/modules/documents/routes.ts:354` |
| `POST` | `/api/folders/:folderId/rebuild-graph` | Rebuild folder topic tree | `apps/api/src/modules/documents/routes.ts:384` |
| `GET` | `/api/folders/:folderId/notes` | List sticky notes for a folder | `apps/api/src/modules/documents/routes.ts:484` |
| `POST` | `/api/folders/:folderId/nodes/:nodeId/notes` | Create a sticky note on a node | `apps/api/src/modules/documents/routes.ts:489` |
| `PATCH` | `/api/folders/:folderId/notes/:noteId` | Update sticky note text or color | `apps/api/src/modules/documents/routes.ts:514` |
| `DELETE` | `/api/folders/:folderId/notes/:noteId` | Delete a sticky note | `apps/api/src/modules/documents/routes.ts:538` |
| `POST` | `/api/rag/search` | Vector similarity search across chunks | `apps/api/src/modules/documents/routes.ts:552` |
| `GET` | `/api/notes` | List all generated Markdown notes | `apps/api/src/modules/notes/routes.ts:19` |
| `POST` | `/api/folders/:folderId/nodes/:nodeId/make-notes` | Generate Markdown note (`short`/`medium`/`detailed`/`direct`) | `apps/api/src/modules/notes/routes.ts:23` |
| `GET` | `/api/notes/:noteId/download` | Download generated `.md` note | `apps/api/src/modules/notes/routes.ts:68` |
| `DELETE` | `/api/notes/:noteId` | Delete a generated note | `apps/api/src/modules/notes/routes.ts:84` |
| `GET` | `/api/settings/api-key` | Read masked Groq/Gemini key & quota status | `apps/api/src/modules/settings/routes.ts:152` |
| `POST` | `/api/settings/api-key` | Save, select, or remove Groq/Gemini API key | `apps/api/src/modules/settings/routes.ts:156` |
