import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateMarkdownNote,
  slugifyFilename,
} from '../apps/api/dist/modules/notes/noteGenerator.js';

test('slugifyFilename generates clean .md filenames', () => {
  assert.equal(slugifyFilename('1.1 SQL Joins & Subqueries!'), '1-1-sql-joins-subqueries.md');
  assert.equal(slugifyFilename('   '), 'notes.md');
});

test('generateMarkdownNote builds structured fallback Markdown with zero AI key', async () => {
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

  assert.equal(aiError, undefined);
  assert.equal(note.source, 'document-structured');
  assert.equal(note.style, 'detailed');
  assert.equal(note.filename, 'acid-properties.md');
  assert.match(note.markdown, /# ACID Properties/);
  assert.match(note.markdown, /\*\*atomicity\*\*/);
  assert.match(note.markdown, /Atomicity ensures all-or-nothing execution/);
});
