import { describe, expect, it } from 'vitest';
import {
  generateMarkdownNote,
  slugifyFilename,
} from '../../modules/notes/noteGenerator.js';

describe('noteGenerator', () => {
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
});
