import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LocalHashEmbedder } from '../../rag/embedder.js';
import { LocalVectorStore } from '../../rag/localVectorStore.js';

describe('LocalVectorStore', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-vec-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('supports upsert, folder-scoped search, persistence, and delete', async () => {
    const filePath = path.join(tmpDir, 'vectors.json');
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

    expect(dbmsMatches).toHaveLength(2);
    expect(dbmsMatches[0].id).toBe('c1');
    expect(dbmsMatches.every((m) => m.metadata.folderId === 'dbms')).toBe(true);

    // Reload from disk to verify persistence
    const reloaded = new LocalVectorStore(filePath);
    await reloaded.deleteByDocument('doc-1');
    const afterDelete = await reloaded.search(queryVec, { folderId: 'dbms', topK: 5 });
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].id).toBe('c2');
  });

  it('backs up corrupt vectors.json instead of silently discarding it and leaves no temp files on save', async () => {
    const filePath = path.join(tmpDir, 'vectors.json');
    fs.writeFileSync(filePath, '{corrupt json', 'utf-8');

    const store = new LocalVectorStore(filePath);
    const filesAfterLoad = fs.readdirSync(tmpDir);
    const backup = filesAfterLoad.find((f) => f.startsWith('vectors.json.corrupt-'));
    expect(backup).toBeDefined();
    expect(fs.readFileSync(path.join(tmpDir, backup!), 'utf-8')).toBe(
      '{corrupt json',
    );

    await store.upsertChunks([
      {
        id: 'c1',
        folderId: 'f1',
        documentId: 'doc-1',
        documentName: 'note.md',
        pageNumber: 1,
        chunkIndex: 0,
        heading: 'Test',
        text: 'valid content',
        embedding: [1, 0, 0],
      },
    ]);

    const filesAfterSave = fs.readdirSync(tmpDir);
    expect(filesAfterSave.some((f) => f.endsWith('.tmp'))).toBe(false);
    expect(JSON.parse(fs.readFileSync(filePath, 'utf-8'))).toHaveLength(1);
  });

  it('returns an empty list for zero or negative topK and avoids -0 cosine distance', async () => {
    const filePath = path.join(tmpDir, 'vectors.json');
    const store = new LocalVectorStore(filePath);
    const vec = [0.6, 0.8];

    await store.upsertChunks([
      {
        id: 'c1',
        folderId: 'f1',
        documentId: 'doc-1',
        documentName: 'a.md',
        pageNumber: 1,
        chunkIndex: 0,
        text: 'first',
        embedding: vec,
      },
      {
        id: 'c2',
        folderId: 'f1',
        documentId: 'doc-1',
        documentName: 'a.md',
        pageNumber: 2,
        chunkIndex: 1,
        text: 'second',
        embedding: [0.8, 0.6],
      },
    ]);

    expect(await store.search(vec, { topK: 0 })).toEqual([]);
    expect(await store.search(vec, { topK: -1 })).toEqual([]);
    const [top] = await store.search(vec, { topK: 1 });
    expect(Object.is(top.distance, 0)).toBe(true);
  });
});
