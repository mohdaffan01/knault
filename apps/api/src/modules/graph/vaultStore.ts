import fs from 'node:fs';
import path from 'node:path';
import type {
  KnowledgeEdge,
  KnowledgeGraph,
  KnowledgeNode,
  SubjectFolder,
  VaultDocument,
} from '@knowledge-vault/shared';

interface PersistedVaultData {
  folders: SubjectFolder[];
  graphs: Record<string, KnowledgeGraph>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'vault-store.json');

/**
 * Lightweight local JSON-backed store for folders and heading graphs while
 * MongoDB integration is deferred. Keeps multiple PDFs inside the same folder
 * merged under one shared Subject root node (e.g., DBMS).
 */
export class VaultStore {
  private data: PersistedVaultData;

  constructor() {
    this.data = this.load();
  }

  private load(): PersistedVaultData {
    try {
      if (!fs.existsSync(DATA_FILE)) {
        return { folders: [], graphs: {} };
      }
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedVaultData;
      return {
        folders: Array.isArray(parsed.folders) ? parsed.folders : [],
        graphs: parsed.graphs && typeof parsed.graphs === 'object' ? parsed.graphs : {},
      };
    } catch {
      return { folders: [], graphs: {} };
    }
  }

  private save(): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  listFolders(): SubjectFolder[] {
    return this.data.folders;
  }

  getFolder(folderId: string): SubjectFolder | undefined {
    return this.data.folders.find((f) => f.id === folderId);
  }

  createFolder(input: { name: string; description?: string }): SubjectFolder {
    const id = `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const folder: SubjectFolder = {
      id,
      name: input.name.trim(),
      description: input.description?.trim() || undefined,
      createdAt: new Date().toISOString(),
      documents: [],
    };
    this.data.folders.unshift(folder);
    this.data.graphs[id] = {
      folderId: id,
      folderName: folder.name,
      nodes: [
        {
          id: `subject_${id.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`,
          parentNodeId: null,
          label: folder.name,
          type: 'subject',
          level: 0,
          summary: `Root subject node for "${folder.name}".`,
          keywords: [],
          references: [],
        },
      ],
      edges: [],
    };
    this.save();
    return folder;
  }

  addDocumentAndGraph(
    folderId: string,
    document: VaultDocument,
    nodes: KnowledgeNode[],
    edges: KnowledgeEdge[],
    meta?: { source?: 'gemini' | 'heading-parser'; maxDepth?: number; totalPages?: number },
  ): SubjectFolder | null {
    const folder = this.getFolder(folderId);
    if (!folder) return null;

    folder.documents.unshift(document);

    const existingGraph = this.data.graphs[folderId] ?? {
      folderId,
      folderName: folder.name,
      nodes: [],
      edges: [],
    };

    const existingNodeIds = new Set(existingGraph.nodes.map((n) => n.id));
    for (const node of nodes) {
      if (!existingNodeIds.has(node.id)) {
        existingGraph.nodes.push(node);
        existingNodeIds.add(node.id);
      }
    }

    const existingEdgeIds = new Set(existingGraph.edges.map((e) => e.id));
    for (const edge of edges) {
      if (!existingEdgeIds.has(edge.id)) {
        existingGraph.edges.push(edge);
        existingEdgeIds.add(edge.id);
      }
    }

    existingGraph.source = meta?.source ?? existingGraph.source;
    existingGraph.maxDepth = Math.max(
      existingGraph.maxDepth ?? 0,
      meta?.maxDepth ?? Math.max(0, ...existingGraph.nodes.map((n) => n.level)),
    );
    existingGraph.totalPages =
      (existingGraph.totalPages ?? 0) + (meta?.totalPages ?? document.pageCount ?? 0);
    existingGraph.rebuiltAt = new Date().toISOString();

    this.data.graphs[folderId] = existingGraph;
    this.save();
    return folder;
  }

  replaceGraph(folderId: string, graph: KnowledgeGraph): KnowledgeGraph | null {
    const folder = this.getFolder(folderId);
    if (!folder) return null;
    this.data.graphs[folderId] = graph;
    this.save();
    return graph;
  }

  getGraph(folderId: string): KnowledgeGraph | null {
    const graph = this.data.graphs[folderId] ?? null;
    if (!graph) return null;
    return graph;
  }

  deleteDocument(folderId: string, documentId: string): boolean {
    const folder = this.getFolder(folderId);
    if (!folder) return false;

    const before = folder.documents.length;
    folder.documents = folder.documents.filter((d) => d.id !== documentId);
    if (folder.documents.length === before) return false;

    const graph = this.data.graphs[folderId];
    if (graph) {
      const removedNodeIds = new Set(
        graph.nodes.filter((n) => n.documentId === documentId).map((n) => n.id),
      );
      graph.nodes = graph.nodes.filter((n) => !removedNodeIds.has(n.id));
      graph.edges = graph.edges.filter(
        (e) => !removedNodeIds.has(e.source) && !removedNodeIds.has(e.target),
      );
    }

    this.save();
    return true;
  }

  deleteFolder(folderId: string): string[] {
    const folder = this.getFolder(folderId);
    if (!folder) return [];
    const docIds = folder.documents.map((d) => d.id);
    this.data.folders = this.data.folders.filter((f) => f.id !== folderId);
    delete this.data.graphs[folderId];
    this.save();
    return docIds;
  }
}
