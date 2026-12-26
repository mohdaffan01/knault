import type { KnowledgeEdge, KnowledgeNode, VaultDocument } from '@knowledge-vault/shared';
import type { ExtractedPage } from '../../rag/types.js';
import sampleFixture from '../fixtures/sampleGraph.json' with { type: 'json' };

export function seedSampleFolder(
  vaultStore: {
    createFolder: (input: { name: string; description?: string }) => { id: string; name: string };
    addDocumentAndGraph: (
      folderId: string,
      doc: VaultDocument,
      nodes: KnowledgeNode[],
      edges: KnowledgeEdge[],
      meta?: { source?: 'gemini' | 'heading-parser'; maxDepth?: number; totalPages?: number },
    ) => unknown;
  },
  pageStore: { savePages: (docId: string, pages: ExtractedPage[]) => void },
) {
  const folder = vaultStore.createFolder({
    name: sampleFixture.folderName,
    description: 'Test OS vault',
  });
  const doc: VaultDocument = {
    ...sampleFixture.document,
    folderId: folder.id,
    status: 'ready',
  };
  const rootId = `subject_${folder.id.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`;
  const nodes: KnowledgeNode[] = [
    {
      id: 'node-scheduling',
      parentNodeId: rootId,
      documentId: doc.id,
      documentName: doc.name,
      label: 'Process Scheduling',
      type: 'unit',
      level: 1,
      summary: 'Overview of CPU scheduling algorithms.',
      keywords: ['CPU', 'ready queue'],
      references: [{ pageNumber: 1, snippet: 'CPU scheduling chooses...' }],
      pageRange: { start: 1, end: 1 },
    },
    {
      id: 'node-deadlocks',
      parentNodeId: rootId,
      documentId: doc.id,
      documentName: doc.name,
      label: 'Deadlocks',
      type: 'unit',
      level: 1,
      summary: 'Conditions and prevention of deadlocks.',
      keywords: ['circular wait'],
      references: [{ pageNumber: 2, snippet: 'A deadlock occurs...' }],
      pageRange: { start: 2, end: 2 },
    },
  ];
  const edges: KnowledgeEdge[] = nodes.map((n) => ({
    id: `edge_${rootId}__${n.id}`,
    source: rootId,
    target: n.id,
    relation: 'contains',
  }));

  pageStore.savePages(doc.id, sampleFixture.pages);
  vaultStore.addDocumentAndGraph(folder.id, doc, nodes, edges, {
    source: 'heading-parser',
    maxDepth: 1,
    totalPages: sampleFixture.pages.length,
  });

  return { folder, doc, nodes, edges };
}
