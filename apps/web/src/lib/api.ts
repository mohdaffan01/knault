import type {
  GeneratedNote,
  KnowledgeGraph,
  NodeContentResponse,
  NoteStyle,
  StickyNote,
  StickyNoteColor,
  SubjectFolder,
} from '@knowledge-vault/shared';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface RagSearchMatch {
  id: string;
  text: string;
  distance: number | null;
  metadata: {
    folderId: string;
    documentId: string;
    documentName: string;
    pageNumber: number;
    chunkIndex: number;
    heading: string;
  };
}

export interface DocumentPageResponse {
  documentId: string;
  pageNumber: number;
  totalPages: number;
  text: string;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchFolders(): Promise<SubjectFolder[]> {
  const res = await fetch(`${API_BASE}/folders`);
  const data = await parseJson<{ folders: SubjectFolder[] }>(res);
  return data.folders;
}

export async function createFolder(input: {
  name: string;
  description?: string;
}): Promise<SubjectFolder> {
  const res = await fetch(`${API_BASE}/folders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ folder: SubjectFolder }>(res);
  return data.folder;
}

export async function uploadDocumentsToFolder(
  folderId: string,
  files: File[],
): Promise<{
  folder: SubjectFolder;
  results: Array<{
    storedInChroma: boolean;
    chromaError?: string;
    graphSource?: 'gemini' | 'heading-parser';
    aiError?: string;
    extractedNodes?: number;
    error?: string;
  }>;
}> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const res = await fetch(`${API_BASE}/folders/${folderId}/documents`, {
    method: 'POST',
    body: formData,
  });
  return parseJson(res);
}

export async function deleteFolderApi(folderId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/folders/${folderId}`, {
    method: 'DELETE',
  });
  await parseJson(res);
}

export async function deleteDocumentApi(
  folderId: string,
  documentId: string,
): Promise<SubjectFolder> {
  const res = await fetch(
    `${API_BASE}/folders/${folderId}/documents/${documentId}`,
    { method: 'DELETE' },
  );
  const data = await parseJson<{ folder: SubjectFolder }>(res);
  return data.folder;
}

export async function fetchFolderGraph(folderId: string): Promise<KnowledgeGraph> {
  const res = await fetch(`${API_BASE}/folders/${folderId}/graph`);
  const data = await parseJson<{ graph: KnowledgeGraph }>(res);
  return data.graph;
}

export async function fetchNodeContent(
  folderId: string,
  nodeId: string,
): Promise<NodeContentResponse> {
  const res = await fetch(
    `${API_BASE}/folders/${encodeURIComponent(folderId)}/nodes/${encodeURIComponent(nodeId)}/content`,
  );
  return parseJson(res);
}

export async function fetchDocumentPage(
  documentId: string,
  pageNumber: number,
): Promise<DocumentPageResponse> {
  const res = await fetch(
    `${API_BASE}/documents/${encodeURIComponent(documentId)}/pages/${pageNumber}`,
  );
  return parseJson(res);
}

export async function rebuildFolderGraph(
  folderId: string,
  mode: 'consolidate' | 'full' = 'consolidate',
): Promise<{
  graph: KnowledgeGraph;
  source: 'gemini' | 'heading-parser';
  aiError?: string;
}> {
  const res = await fetch(
    `${API_BASE}/folders/${encodeURIComponent(folderId)}/rebuild-graph`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    },
  );
  return parseJson(res);
}

export async function searchRagChunks(
  query: string,
  folderId?: string,
): Promise<RagSearchMatch[]> {
  const res = await fetch(`${API_BASE}/rag/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, folderId, topK: 5 }),
  });
  const data = await parseJson<{ matches: RagSearchMatch[] }>(res);
  return data.matches;
}

export async function fetchFolderNotes(folderId: string): Promise<StickyNote[]> {
  const res = await fetch(`${API_BASE}/folders/${encodeURIComponent(folderId)}/notes`);
  const data = await parseJson<{ notes: StickyNote[] }>(res);
  return data.notes;
}

export async function createStickyNote(
  folderId: string,
  nodeId: string,
  content: string,
  color: StickyNoteColor,
): Promise<StickyNote> {
  const res = await fetch(
    `${API_BASE}/folders/${encodeURIComponent(folderId)}/nodes/${encodeURIComponent(nodeId)}/notes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, color }),
    },
  );
  const data = await parseJson<{ note: StickyNote }>(res);
  return data.note;
}

export async function updateStickyNote(
  folderId: string,
  noteId: string,
  patch: { content?: string; color?: StickyNoteColor },
): Promise<StickyNote> {
  const res = await fetch(
    `${API_BASE}/folders/${encodeURIComponent(folderId)}/notes/${encodeURIComponent(noteId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    },
  );
  const data = await parseJson<{ note: StickyNote }>(res);
  return data.note;
}

export async function deleteStickyNote(
  folderId: string,
  noteId: string,
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/folders/${encodeURIComponent(folderId)}/notes/${encodeURIComponent(noteId)}`,
    { method: 'DELETE' },
  );
  await parseJson(res);
}

export async function fetchCreatedNotes(): Promise<GeneratedNote[]> {
  const res = await fetch(`${API_BASE}/notes`);
  const data = await parseJson<{ notes: GeneratedNote[] }>(res);
  return data.notes;
}

export async function makeNodeNotes(
  folderId: string,
  nodeId: string,
  options: { style: NoteStyle; customPrompt?: string },
): Promise<{ note: GeneratedNote; aiError?: string }> {
  const res = await fetch(
    `${API_BASE}/folders/${encodeURIComponent(folderId)}/nodes/${encodeURIComponent(nodeId)}/make-notes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    },
  );
  return parseJson(res);
}

export async function deleteCreatedNote(noteId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(noteId)}`, {
    method: 'DELETE',
  });
  await parseJson(res);
}

export function triggerMarkdownDownload(filename: string, markdown: string): void {
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.md') ? filename : `${filename}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export type AiProvider = 'gemini' | 'groq';

export interface ProviderKeyStatus {
  hasKey: boolean;
  source: 'user' | 'env' | 'none';
  maskedKey: string;
  model: string;
  quotaExceeded?: boolean;
  quotaMessage?: string | null;
  quotaAt?: string | null;
}

export interface ApiKeyStatus extends ProviderKeyStatus {
  provider: AiProvider;
  gemini: ProviderKeyStatus;
  groq: ProviderKeyStatus;
}

export async function fetchApiKeyStatus(): Promise<ApiKeyStatus> {
  const res = await fetch(`${API_BASE}/settings/api-key`);
  return parseJson(res);
}

export async function saveAiApiKey(payload: {
  provider: AiProvider;
  apiKey?: string;
  action?: 'save' | 'remove' | 'select';
}): Promise<ApiKeyStatus> {
  const res = await fetch(`${API_BASE}/settings/api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}
