import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { RagSystem } from '../apps/api/dist/rag/pipeline.js';

test('RagSystem processes a Markdown document fully offline with zero AI API calls', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-rag-test-'));
  const vectorPath = path.join(tmpDir, 'vectors.json');

  try {
    const rag = new RagSystem({
      mode: 'local',
      localStorePath: vectorPath,
      geminiApiKey: '', // Explicitly disabled — zero AI calls
    });

    assert.equal(rag.aiEnabled, false);

    const sampleMd = Buffer.from(
      [
        '# UNIT 1: Operating Systems',
        'An operating system manages computer hardware and software resources.',
        '## 1.1 Process Management',
        'Processes are executing programs scheduled by the CPU.',
        '### 1.1.1 Context Switching',
        'Context switching saves and restores CPU state between processes.',
      ].join('\n'),
      'utf-8',
    );

    const result = await rag.processDocument({
      folderId: 'folder-os',
      folderName: 'Operating Systems',
      documentId: 'doc-os-1',
      documentName: 'os-notes.md',
      fileBuffer: sampleMd,
    });

    assert.equal(result.graphSource, 'heading-parser');
    assert.equal(result.storedInChroma, true);
    assert.equal(result.pageCount, 1);
    assert.ok(result.chunkCount >= 1);
    assert.ok(result.nodes.length >= 4);
    assert.equal(result.edges.length, result.nodes.length - 1);

    const matches = await rag.search('context switching CPU state', {
      folderId: 'folder-os',
      topK: 3,
    });
    assert.ok(matches.length >= 1);
    assert.match(matches[0].text, /Context switching/i);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
