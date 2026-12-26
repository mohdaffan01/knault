import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RagSystem } from '../../rag/pipeline.js';

describe('RagSystem offline pipeline', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-rag-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('processes a Markdown document fully offline with zero AI API calls', async () => {
    const vectorPath = path.join(tmpDir, 'vectors.json');
    const rag = new RagSystem({
      mode: 'local',
      localStorePath: vectorPath,
      geminiApiKey: '', // Explicitly disabled — zero AI calls
    });

    expect(rag.aiEnabled).toBe(false);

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

    expect(result.graphSource).toBe('heading-parser');
    expect(result.storedInChroma).toBe(true);
    expect(result.pageCount).toBe(1);
    expect(result.chunkCount).toBeGreaterThanOrEqual(1);
    expect(result.nodes.length).toBeGreaterThanOrEqual(4);
    expect(result.edges).toHaveLength(result.nodes.length - 1);

    const matches = await rag.search('context switching CPU state', {
      folderId: 'folder-os',
      topK: 3,
    });
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(matches[0].text).toMatch(/Context switching/i);
  });
});
