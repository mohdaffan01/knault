import assert from 'node:assert/strict';
import test from 'node:test';
import { chunkPages } from '../apps/api/dist/rag/chunker.js';

test('chunkPages preserves pageNumber, folderId, documentId, and heading metadata', () => {
  const pages = [
    {
      pageNumber: 1,
      text: 'UNIT 1: Overview\n' + 'Database systems manage structured data efficiently. '.repeat(25),
      lines: [
        { text: 'UNIT 1: Overview', fontSize: 16, pageNumber: 1 },
        { text: 'Database systems manage structured data efficiently.', fontSize: 10, pageNumber: 1 },
      ],
    },
    {
      pageNumber: 2,
      text: '1.1 ER Model\nEntities represent real-world objects and attributes describe them.',
      lines: [
        { text: '1.1 ER Model', fontSize: 14, pageNumber: 2 },
        { text: 'Entities represent real-world objects.', fontSize: 10, pageNumber: 2 },
      ],
    },
  ];

  const chunks = chunkPages(
    pages,
    { folderId: 'folder-1', documentId: 'doc-1', documentName: 'dbms.md' },
    { chunkSize: 300, chunkOverlap: 60 },
  );

  assert.ok(chunks.length >= 3);
  assert.equal(chunks[0].folderId, 'folder-1');
  assert.equal(chunks[0].documentId, 'doc-1');
  assert.equal(chunks[0].pageNumber, 1);
  assert.equal(chunks[0].heading, 'UNIT 1: Overview');
  assert.equal(chunks[chunks.length - 1].pageNumber, 2);
  assert.equal(chunks[chunks.length - 1].heading, '1.1 ER Model');
});

test('chunkPages skips empty pages cleanly', () => {
  const chunks = chunkPages(
    [{ pageNumber: 1, text: '   \n\n  ', lines: [] }],
    { folderId: 'f', documentId: 'd', documentName: 'empty.txt' },
  );
  assert.equal(chunks.length, 0);
});
