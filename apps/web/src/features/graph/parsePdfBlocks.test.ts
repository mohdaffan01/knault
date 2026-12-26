import { describe, expect, it } from 'vitest';
import { parsePdfBlocks } from './parsePdfBlocks';

describe('parsePdfBlocks', () => {
  it('returns an empty array for blank or whitespace-only text', () => {
    expect(parsePdfBlocks('')).toEqual([]);
    expect(parsePdfBlocks('   \n\n\t  ')).toEqual([]);
  });

  it('parses dividers, headings, normalized bullets, ordered lists, code, and paragraphs', () => {
    const sample = [
      '━━━ Page 2 ━━━',
      '1. Process Scheduling',
      '\uF0B7 First bullet item',
      '• Second item with job-',
      'type continuation',
      '',
      '1) Ready queue',
      '2) Running state',
      '',
      'SELECT * FROM processes',
      'WHERE state = "ready";',
      '',
      'Short explanatory paragraph here.',
    ].join('\n');

    const blocks = parsePdfBlocks(sample);

    expect(blocks).toEqual([
      { kind: 'page-divider', label: 'Page 2' },
      { kind: 'heading', text: '1. Process Scheduling' },
      {
        kind: 'bullet-list',
        items: ['First bullet item', 'Second item with job-type continuation'],
      },
      {
        kind: 'ordered-list',
        items: [
          { marker: '1)', text: 'Ready queue' },
          { marker: '2)', text: 'Running state' },
        ],
      },
      {
        kind: 'code',
        lines: ['SELECT * FROM processes', 'WHERE state = "ready";'],
      },
      { kind: 'paragraph', text: 'Short explanatory paragraph here.' },
    ]);
  });

  it('parses markdown-style pipe tables with a separator row', () => {
    const sample = [
      '| Algorithm | Preemptive |',
      '| --- | --- |',
      '| FCFS | No |',
      '| Round Robin | Yes |',
    ].join('\n');

    expect(parsePdfBlocks(sample)).toEqual([
      {
        kind: 'table',
        headers: ['Algorithm', 'Preemptive'],
        rows: [
          ['FCFS', 'No'],
          ['Round Robin', 'Yes'],
        ],
      },
    ]);
  });

  it('parses whitespace-aligned tables into header and row arrays', () => {
    const sample = [
      'Normal Form   Key Dependency',
      '1NF           Atomic values',
      '2NF           Full key',
    ].join('\n');

    expect(parsePdfBlocks(sample)).toEqual([
      {
        kind: 'table',
        headers: ['Normal Form', 'Key Dependency'],
        rows: [
          ['1NF', 'Atomic values'],
          ['2NF', 'Full key'],
        ],
      },
    ]);
  });
});
