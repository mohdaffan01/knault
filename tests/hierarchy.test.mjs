import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHeadingGraph } from '../apps/api/dist/rag/hierarchyBuilder.js';
import { finalizeTree } from '../apps/api/dist/rag/treeUtils.js';

test('buildHeadingGraph creates multi-level hierarchy and filters SQL/table noise', () => {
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
  assert.ok(labels.includes('DBMS'));
  assert.ok(labels.includes('UNIT 1: Database Foundations'));
  assert.ok(labels.includes('1. All About DBMS'));
  assert.ok(labels.includes('1.1 Database Languages'));
  assert.ok(labels.includes('1.1.1 Data Definition Language'));

  // Noise must NOT become graph nodes
  assert.ok(!labels.some((l) => l.includes('SELECT *')));
  assert.ok(!labels.some((l) => l.includes('PR1')));
  assert.ok(!labels.some((l) => l.startsWith('Figure 1')));

  // Every non-root edge points to an existing node
  const ids = new Set(nodes.map((n) => n.id));
  assert.ok(edges.every((e) => ids.has(e.source) && ids.has(e.target)));
  assert.ok(Math.max(...nodes.map((n) => n.level)) >= 4);
});

test('finalizeTree groups excess siblings when maxChildrenFallback is exceeded', () => {
  const nodes = [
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
    ...Array.from({ length: 14 }, (_, i) => ({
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

  assert.ok(directRootChildren.length <= 10);
  assert.equal(result.nodes[0].pageRange?.start, 1);
  assert.equal(result.nodes[0].pageRange?.end, 14);
});
