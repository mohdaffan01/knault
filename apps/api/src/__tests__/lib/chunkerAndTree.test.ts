import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeNode } from '@knowledge-vault/shared';
import { slugifyFilename } from '../../modules/notes/noteGenerator.js';
import { chunkPages } from '../../rag/chunker.js';
import { finalizeTree } from '../../rag/treeUtils.js';

describe('chunkPages', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('skips blank pages and preserves heading and page metadata', () => {
    const chunks = chunkPages(
      [
        { pageNumber: 1, text: '   \n\n  ', lines: [] },
        {
          pageNumber: 2,
          text: 'Unit 1 Introduction\nOperating systems manage CPU, memory, and I/O devices.',
          lines: [
            { text: 'Unit 1 Introduction', fontSize: 16, pageNumber: 2 },
            {
              text: 'Operating systems manage CPU, memory, and I/O devices.',
              fontSize: 12,
              pageNumber: 2,
            },
          ],
        },
      ],
      { folderId: 'folder-1', documentId: 'doc-1', documentName: 'os.pdf' },
    );

    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toMatchObject({
      id: 'doc-1_chunk_0',
      folderId: 'folder-1',
      documentId: 'doc-1',
      documentName: 'os.pdf',
      pageNumber: 2,
      chunkIndex: 0,
      heading: 'Unit 1 Introduction',
    });
  });

  it('splits long text into overlapping chunks with monotonic chunkIndex', () => {
    const sentence = 'Processes communicate using pipes or shared memory regions. ';
    const longText = sentence.repeat(20);
    const chunks = chunkPages(
      [{ pageNumber: 3, text: longText, lines: [] }],
      { folderId: 'f', documentId: 'd', documentName: 'ipc.pdf' },
      { chunkSize: 300, chunkOverlap: 60 },
    );

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.map((c) => c.chunkIndex)).toEqual(chunks.map((_, i) => i));
    expect(chunks.every((c) => c.pageNumber === 3)).toBe(true);
  });
});

describe('finalizeTree', () => {
  it('computes bottom-up pageRange, assigns types by depth, and sorts siblings by page', () => {
    const nodes: KnowledgeNode[] = [
      {
        id: 'root',
        parentNodeId: null,
        label: 'DBMS',
        type: 'concept',
        level: 9,
        summary: '',
        keywords: [],
        references: [],
      },
      {
        id: 'u2',
        parentNodeId: 'root',
        label: 'Transactions',
        type: 'concept',
        level: 5,
        summary: '',
        keywords: [],
        references: [{ pageNumber: 12, snippet: 'ACID' }],
      },
      {
        id: 'u1',
        parentNodeId: 'root',
        label: 'Normalization',
        type: 'concept',
        level: 5,
        summary: '',
        keywords: [],
        references: [{ pageNumber: 3, snippet: '1NF' }],
      },
    ];

    const result = finalizeTree(nodes, []);
    expect(result.maxDepth).toBe(1);
    expect(result.nodes.map((n) => n.id)).toEqual(['root', 'u1', 'u2']);
    expect(result.nodes[0]).toMatchObject({
      type: 'subject',
      level: 0,
      pageRange: { start: 3, end: 12 },
    });
    expect(result.nodes[1]).toMatchObject({
      type: 'unit',
      level: 1,
      pageRange: { start: 3, end: 3 },
    });
    expect(result.edges).toEqual([
      { id: 'edge_root__u1', source: 'root', target: 'u1', relation: 'contains' },
      { id: 'edge_root__u2', source: 'root', target: 'u2', relation: 'contains' },
    ]);
  });
});

describe('slugifyFilename', () => {
  it('normalizes labels and falls back to notes.md when empty', () => {
    expect(slugifyFilename('1. B+ Trees & Hashing!')).toBe('1-b-trees-hashing.md');
    expect(slugifyFilename('!!!')).toBe('notes.md');
  });
});
