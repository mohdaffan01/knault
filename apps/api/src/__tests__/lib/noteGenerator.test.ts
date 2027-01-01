import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  generateMarkdownNote,
  slugifyFilename,
} from '../../modules/notes/noteGenerator.js';

describe('noteGenerator', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it('generates clean .md filenames', () => {
    expect(slugifyFilename('1.1 SQL Joins & Subqueries!')).toBe('1-1-sql-joins-subqueries.md');
    expect(slugifyFilename('   ')).toBe('notes.md');
  });

  it('builds structured fallback Markdown with zero AI key', async () => {
    const { note, aiError } = await generateMarkdownNote({
      folder: {
        id: 'f1',
        name: 'DBMS',
        createdAt: new Date().toISOString(),
        documents: [],
      },
      node: {
        id: 'n1',
        parentNodeId: 'root',
        documentId: 'd1',
        documentName: 'dbms.md',
        label: 'ACID Properties',
        type: 'topic',
        level: 1,
        summary: 'ACID guarantees reliable transaction processing.',
        keywords: ['atomicity', 'consistency', 'isolation', 'durability'],
        references: [{ pageNumber: 10, snippet: 'ACID properties...' }],
        pageRange: { start: 10, end: 11 },
      },
      content: {
        nodeId: 'n1',
        label: 'ACID Properties',
        summary: 'ACID guarantees reliable transaction processing.',
        pageRange: { start: 10, end: 11 },
        totalMatchedPages: 2,
        sectionContent: 'Atomicity ensures all-or-nothing execution.',
        pages: [],
        truncatedForView: false,
      },
      style: 'detailed',
      customPrompt: 'Highlight definitions',
      geminiApiKey: '', // Explicitly NO AI key used
    });

    expect(aiError).toBeUndefined();
    expect(note.source).toBe('document-structured');
    expect(note.style).toBe('detailed');
    expect(note.filename).toBe('acid-properties.md');
    expect(note.markdown).toMatch(/# ACID Properties/);
    expect(note.markdown).toMatch(/\*\*atomicity\*\*/);
    expect(note.markdown).toMatch(/Atomicity ensures all-or-nothing execution/);
  });

  it('generates notes via local Ollama and falls back gracefully when unreachable', async () => {
    const sampleInput = {
      folder: {
        id: 'f1',
        name: 'DBMS',
        createdAt: new Date().toISOString(),
        documents: [],
      },
      node: {
        id: 'n1',
        parentNodeId: 'root',
        documentId: 'd1',
        documentName: 'dbms.md',
        label: 'ACID Properties',
        type: 'topic' as const,
        level: 1,
        summary: 'ACID guarantees reliable transaction processing.',
        keywords: ['atomicity'],
        references: [{ pageNumber: 1, snippet: 'ACID...' }],
        pageRange: { start: 1, end: 1 },
      },
      content: {
        nodeId: 'n1',
        label: 'ACID Properties',
        summary: 'ACID guarantees reliable transaction processing.',
        pageRange: { start: 1, end: 1 },
        totalMatchedPages: 1,
        sectionContent: 'Atomicity ensures all-or-nothing execution.',
        pages: [],
        truncatedForView: false,
      },
      style: 'medium' as const,
      provider: 'ollama' as const,
      ollamaBaseUrl: 'http://127.0.0.1:11434',
      geminiModel: 'llama3.2',
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: 'llama3.2',
          done_reason: 'stop',
          message: { content: '```markdown\n# ACID\n- **Atomicity**\n```' },
        }),
        { status: 200 },
      ),
    );

    const ok = await generateMarkdownNote(sampleInput);
    expect(ok.aiError).toBeUndefined();
    expect(ok.note.source).toBe('gemini');
    expect(ok.note.markdown).toBe('# ACID\n- **Atomicity**');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new TypeError('connection refused'),
    );

    const fallback = await generateMarkdownNote(sampleInput);
    expect(fallback.aiError).toMatch(/Cannot reach Ollama server/i);
    expect(fallback.note.source).toBe('document-structured');
    expect(fallback.note.markdown).toMatch(/Atomicity ensures all-or-nothing execution/);
  });
});
