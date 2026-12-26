import { describe, expect, it } from 'vitest';
import type { KnowledgeNode } from '@knowledge-vault/shared';
import { buildHeadingGraph } from '../../rag/hierarchyBuilder.js';
import { finalizeTree } from '../../rag/treeUtils.js';

describe('hierarchyBuilder & finalizeTree fallback', () => {
  it('creates multi-level hierarchy and filters SQL/table noise', () => {
    const pages = [
      {
        pageNumber: 1,
        text: '',
        lines: [
          { text: 'UNIT 1: Database Foundations', fontSize: 18, pageNumber: 1 },
          { text: '1. All About DBMS', fontSize: 12, pageNumber: 1 },
          { text: 'DBMS manages structured data.', fontSize: 10, pageNumber: 1 },
          { text: '1.1 Database Languages', fontSize: 11, pageNumber: 1 },
          { text: '1.1.1 Data Definition Language', fontSize: 10, pageNumber: 1 },
          { text: 'SELECT * FROM STUDENT;', fontSize: 10, pageNumber: 1 },
          { text: 'PR1 – PR1 PS1 PS1 –', fontSize: 10, pageNumber: 1 },
          { text: 'Figure 1: Architecture', fontSize: 10, pageNumber: 1 },
        ],
      },
    ];

    const { nodes, edges } = buildHeadingGraph(pages, {
      folderId: 'f1',
      folderName: 'DBMS',
      documentId: 'doc1',
      documentName: 'dbms.pdf',
    });

    const labels = nodes.map((n) => n.label);
    expect(labels).toContain('DBMS');
    expect(labels).toContain('UNIT 1: Database Foundations');
    expect(labels).toContain('1. All About DBMS');
    expect(labels).toContain('1.1 Database Languages');
    expect(labels).toContain('1.1.1 Data Definition Language');

    // Noise must NOT become graph nodes
    expect(labels.some((l) => l.includes('SELECT *'))).toBe(false);
    expect(labels.some((l) => l.includes('PR1'))).toBe(false);
    expect(labels.some((l) => l.startsWith('Figure 1'))).toBe(false);

    const ids = new Set(nodes.map((n) => n.id));
    expect(edges.every((e) => ids.has(e.source) && ids.has(e.target))).toBe(true);
    expect(Math.max(...nodes.map((n) => n.level))).toBeGreaterThanOrEqual(4);
  });

  it('groups excess siblings when maxChildrenFallback is exceeded', () => {
    const nodes: KnowledgeNode[] = [
      {
        id: 'root',
        parentNodeId: null,
        label: 'Subject',
        type: 'subject',
        level: 0,
        summary: '',
        keywords: [],
        references: [],
      },
      ...Array.from({ length: 14 }, (_, i): KnowledgeNode => ({
        id: `n-${i + 1}`,
        parentNodeId: 'root',
        label: `Topic ${i + 1}`,
        type: 'topic',
        level: 1,
        summary: '',
        keywords: [],
        references: [{ pageNumber: i + 1, snippet: `Page ${i + 1}` }],
      })),
    ];

    const result = finalizeTree(nodes, [], { maxChildrenFallback: 10 });
    const directRootChildren = result.nodes.filter((n) => n.parentNodeId === 'root');

    expect(directRootChildren.length).toBeLessThanOrEqual(10);
    expect(result.nodes[0].pageRange).toEqual({ start: 1, end: 14 });
  });
});
