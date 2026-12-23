export type DocumentStatus =
  | 'uploaded'
  | 'extracting'
  | 'ocr_processing'
  | 'indexing'
  | 'generating_graph'
  | 'ready'
  | 'failed';

export interface PageReference {
  pageNumber: number;
  snippet: string;
}

export interface PageRange {
  start: number;
  end: number;
}

export type KnowledgeNodeType = 'subject' | 'unit' | 'topic' | 'subtopic' | 'concept';

export interface KnowledgeNode {
  id: string;
  parentNodeId: string | null;
  documentId?: string;
  documentName?: string;
  label: string;
  type: KnowledgeNodeType;
  level: number;
  summary: string;
  keywords: string[];
  references: PageReference[];
  pageRange?: PageRange;
}

export interface KnowledgeEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export interface KnowledgeGraph {
  folderId: string;
  folderName: string;
  source?: 'gemini' | 'heading-parser';
  maxDepth?: number;
  totalPages?: number;
  rebuiltAt?: string;
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

export interface PdfPageContent {
  documentId: string;
  documentName: string;
  pageNumber: number;
  text: string;
}

export interface NodeContentResponse {
  nodeId: string;
  label: string;
  summary: string;
  pageRange: PageRange | null;
  totalMatchedPages: number;
  sectionContent: string;
  pages: PdfPageContent[];
  truncatedForView: boolean;
}

export interface VaultDocument {
  id: string;
  folderId: string;
  name: string;
  size: number;
  pageCount?: number;
  chunkCount?: number;
  status: DocumentStatus;
  errorMessage?: string;
  uploadedAt: string;
}

export interface SubjectFolder {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  documents: VaultDocument[];
}

export type StickyNoteColor = 'yellow' | 'green' | 'blue' | 'pink' | 'purple';

export interface StickyNote {
  id: string;
  folderId: string;
  nodeId: string;
  content: string;
  color: StickyNoteColor;
  createdAt: string;
  updatedAt: string;
}

export type NoteStyle = 'short' | 'medium' | 'detailed' | 'direct';

export interface GeneratedNote {
  id: string;
  folderId: string;
  folderName: string;
  nodeId: string;
  nodeLabel: string;
  title: string;
  filename: string;
  markdown: string;
  style?: NoteStyle;
  customPrompt?: string;
  pageRange?: PageRange;
  source: 'gemini' | 'document-structured';
  createdAt: string;
  updatedAt: string;
}
