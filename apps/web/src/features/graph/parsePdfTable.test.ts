import { describe, expect, it } from 'vitest';
import { tryParsePdfTable } from './parsePdfTable';

describe('tryParsePdfTable', () => {
  it('parses a pipe-delimited markdown table with a separator row', () => {
    const lines = [
      '| Name | Role | Score |',
      '| --- | --- | --- |',
      '| Alice | Admin | 95 |',
      '| Bob | User | 88 |',
      'Trailing paragraph',
    ];
    const result = tryParsePdfTable(lines, 0);
    expect(result).toEqual({
      headers: ['Name', 'Role', 'Score'],
      rows: [
        ['Alice', 'Admin', '95'],
        ['Bob', 'User', '88'],
      ],
      nextIndex: 4,
      trailingText: '',
    });
  });

  it('parses a pipe-delimited table without a separator when at least 2 data rows exist', () => {
    const lines = ['Key | Value', 'A | 1', 'B | 2'];
    const result = tryParsePdfTable(lines, 0);
    expect(result).toEqual({
      headers: ['Key', 'Value'],
      rows: [
        ['A', '1'],
        ['B', '2'],
      ],
      nextIndex: 3,
      trailingText: '',
    });
  });

  it('returns null for a pipe-delimited table without a separator and fewer than 2 rows', () => {
    const lines = ['Key | Value', 'A | 1'];
    expect(tryParsePdfTable(lines, 0)).toBeNull();
  });

  it('parses a space/tab-aligned table with at least 2 rows', () => {
    const lines = [
      'Model     Latency   Accuracy',
      'Alpha     12ms      94%',
      'Beta      18ms      97%',
      '',
    ];
    const result = tryParsePdfTable(lines, 0);
    expect(result).toEqual({
      headers: ['Model', 'Latency', 'Accuracy'],
      rows: [
        ['Alpha', '12ms', '94%'],
        ['Beta', '18ms', '97%'],
      ],
      nextIndex: 3,
      trailingText: '',
    });
  });

  it('parses an uppercase header table with numeric/uppercase data tokens', () => {
    const lines = ['ID CODE SCORE', 'A1 X9 100', 'B2 Y8 95'];
    const result = tryParsePdfTable(lines, 0);
    expect(result).toEqual({
      headers: ['ID', 'CODE', 'SCORE'],
      rows: [
        ['A1', 'X9', '100'],
        ['B2', 'Y8', '95'],
      ],
      nextIndex: 3,
      trailingText: '',
    });
  });

  it('returns null for plain prose lines', () => {
    const lines = ['This is a normal sentence.', 'Another normal line.'];
    expect(tryParsePdfTable(lines, 0)).toBeNull();
  });
});
