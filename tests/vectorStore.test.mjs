import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { LocalHashEmbedder } from '../apps/api/dist/rag/embedder.js';
import { LocalVectorStore } from '../apps/api/dist/rag/localVectorStore.js';

test('LocalVectorStore supports upsert, folder-scoped search, persistence, and delete', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-vec-test-'));
  const filePath = path.join(tmpDir, 'vectors.json');

  try {
    const embedder = new LocalHashEmbedder(128);
    const store = new LocalVectorStore(filePath);

    const texts = [
      'ACID properties ensure reliable database transactions',
      'Deadlock occurs when transactions wait cyclically for locks',
      'Photosynthesis happens inside plant chloroplasts',
    ];
    const embeddings = await embedder.embedBatch(texts);

    await store.upsertChunks([
      {
        id: 'c1',
        folderId: 'dbms',
        documentId: 'doc-1',
        documentName: 'dbms.md',
        pageNumber: 1,
        chunkIndex: 0,
        heading: 'ACID',
        text: texts[0],
        embedding: embeddings[0],
      },
      {
        id: 'c2',
        folderId: 'dbms',
        documentId: 'doc-2',
        documentName: 'locks.md',
        pageNumber: 5,
        chunkIndex: 0,
        heading: 'Deadlock',
        text: texts[1],
        embedding: embeddings[1],
      },
      {
        id: 'c3',
        folderId: 'biology',
        documentId: 'doc-3',
        documentName: 'bio.md',
        pageNumber: 1,
        chunkIndex: 0,
        heading: 'Plants',
        text: texts[2],
        embedding: embeddings[2],
      },
    ]);

    const queryVec = await embedder.embedText('database transactions ACID');
    const dbmsMatches = await store.search(queryVec, { folderId: 'dbms', topK: 2 });

    assert.equal(dbmsMatches.length, 2);
    assert.equal(dbmsMatches[0].id, 'c1');
    assert.ok(dbmsMatches.every((m) => m.metadata.folderId === 'dbms'));

    // Reload from disk to verify persistence
    const reloaded = new LocalVectorStore(filePath);
    await reloaded.deleteByDocument('doc-1');
    const afterDelete = await reloaded.search(queryVec, { folderId: 'dbms', topK: 5 });
    assert.equal(afterDelete.length, 1);
    assert.equal(afterDelete[0].id, 'c2');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
