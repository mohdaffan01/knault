import { describe, expect, it } from 'vitest';
import {
  buildRowsFromDataTokens,
  buildRowsFromSequentialIds,
  getTokenShape,
  hasConsistentColumnShapes,
  inferColumnShapes,
  orderHeadersFromContext,
  padRow,
} from './pdfTableRows';

describe('getTokenShape', () => {
  it('classifies long numeric IDs as long-num', () => {
    expect(getTokenShape('1234567')).toBe('long-num');
    expect(getTokenShape('2026010199')).toBe('long-num');
  });

  it('classifies integers and decimals under 7 digits as num', () => {
    expect(getTokenShape('0')).toBe('num');
    expect(getTokenShape('123456')).toBe('num');
    expect(getTokenShape('42.5')).toBe('num');
    expect(getTokenShape('0.001')).toBe('num');
  });

  it('classifies letter-led tokens with allowed punctuation as alpha', () => {
    expect(getTokenShape('Alice')).toBe('alpha');
    expect(getTokenShape('user_name')).toBe('alpha');
    expect(getTokenShape('foo.bar-baz')).toBe('alpha');
  });

  it('classifies mixed or symbol tokens as other', () => {
    expect(getTokenShape('A123')).toBe('other');
    expect(getTokenShape('$100')).toBe('other');
    expect(getTokenShape('12-34')).toBe('other');
    expect(getTokenShape('')).toBe('other');
  });
});

describe('padRow', () => {
  it('pads shorter rows with empty strings', () => {
    expect(padRow(['1', 'Alice'], 4)).toEqual(['1', 'Alice', '', '']);
    expect(padRow([], 2)).toEqual(['', '']);
  });

  it('returns the same values when row length equals colCount', () => {
    expect(padRow(['1', 'Alice', '95'], 3)).toEqual(['1', 'Alice', '95']);
  });

  it('truncates longer rows to colCount', () => {
    expect(padRow(['1', 'Alice', '95', 'extra'], 3)).toEqual(['1', 'Alice', '95']);
  });
});

describe('inferColumnShapes', () => {
  it('infers the dominant shape for each column', () => {
    const rows = [
      ['1', 'Alice', '1000001', '9.5'],
      ['2', 'Bob', '1000002', '8.0'],
      ['3', 'C1', '1000003', '7.2'],
    ];
    expect(inferColumnShapes(rows, 4)).toEqual(['num', 'alpha', 'long-num', 'num']);
  });

  it('returns null entries when no complete rows are provided', () => {
    expect(inferColumnShapes([], 3)).toEqual([null, null, null]);
  });
});

describe('hasConsistentColumnShapes', () => {
  it('returns false when given fewer than 2 rows', () => {
    expect(hasConsistentColumnShapes([], 2)).toBe(false);
    expect(hasConsistentColumnShapes([['1', 'Alice']], 2)).toBe(false);
  });

  it('returns true when at least 75% of columns match in at least 75% of rows', () => {
    const rows = [
      ['1', 'Alice', '10'],
      ['2', 'Bob', '20'],
      ['3', 'Carol', '30'],
      ['4', 'Dave', '40'],
    ];
    expect(hasConsistentColumnShapes(rows, 3)).toBe(true);

    const mostlyConsistent = [
      ['1', 'Alice', '10', 'A1'],
      ['2', 'Bob', '20', '2'],
      ['3', 'Carol', '30', 'X'],
      ['4', 'Dave', '40', '9.9'],
    ];
    expect(hasConsistentColumnShapes(mostlyConsistent, 4)).toBe(true);
  });

  it('returns false when too many columns are inconsistent', () => {
    const inconsistent = [
      ['1', 'Alice', '10'],
      ['Bob', '2', 'C3'],
      ['3', 'D4', 'Eve'],
      ['F5', '4', '6'],
    ];
    expect(hasConsistentColumnShapes(inconsistent, 3)).toBe(false);
  });
});

describe('buildRowsFromSequentialIds', () => {
  it('splits sequential ID-anchored rows cleanly', () => {
    const tokens = ['1', 'Alice', '10', '2', 'Bob', '20', '3', 'Carol', '30'];
    expect(buildRowsFromSequentialIds(tokens, 3)).toEqual([
      ['1', 'Alice', '10'],
      ['2', 'Bob', '20'],
      ['3', 'Carol', '30'],
    ]);
  });

  it('prefers exact colCount anchor over an earlier matching small integer cell', () => {
    const tokens = ['1', '2', 'Alice', '2', '3', 'Bob'];
    expect(buildRowsFromSequentialIds(tokens, 3)).toEqual([
      ['1', '2', 'Alice'],
      ['2', '3', 'Bob'],
    ]);
  });

  it('realigns stray tokens into a short segment using inferred column shapes', () => {
    const tokens = [
      '1', 'Alice', '90', 'EXTRA',
      '2', 'Bob', '85',
      '3', '95',
    ];
    expect(buildRowsFromSequentialIds(tokens, 3)).toEqual([
      ['1', 'Alice', '90'],
      ['2', 'Bob', '85'],
      ['3', 'EXTRA', '95'],
    ]);
  });

  it('pads incomplete rows when there are no complete rows to infer shapes from', () => {
    const tokens = ['1', 'Alice', '2', 'Bob'];
    expect(buildRowsFromSequentialIds(tokens, 3)).toEqual([
      ['1', 'Alice', ''],
      ['2', 'Bob', ''],
    ]);
  });

  it('returns null when tokens do not start with a short numeric ID or have fewer than 2 anchors', () => {
    expect(buildRowsFromSequentialIds(['abc', 'def', 'ghi'], 3)).toBeNull();
    expect(buildRowsFromSequentialIds(['12345', 'a', 'b', '12346', 'c', 'd'], 3)).toBeNull();
    expect(buildRowsFromSequentialIds(['1', 'Alice', '10'], 3)).toBeNull();
    expect(buildRowsFromSequentialIds([], 2)).toBeNull();
  });
});

describe('buildRowsFromDataTokens', () => {
  it('delegates to sequential ID splitting when anchors are present', () => {
    const tokens = ['10', 'Alpha', '100', '11', 'Beta', '200'];
    expect(buildRowsFromDataTokens(tokens, 3)).toEqual([
      ['10', 'Alpha', '100'],
      ['11', 'Beta', '200'],
    ]);
  });

  it('falls back to fixed-width slicing when shapes are consistent', () => {
    const tokens = ['Alice', '10', 'Bob', '20', 'Carol', '30'];
    expect(buildRowsFromDataTokens(tokens, 2)).toEqual([
      ['Alice', '10'],
      ['Bob', '20'],
      ['Carol', '30'],
    ]);
  });

  it('returns null for indivisible token counts, single rows, or inconsistent columns', () => {
    expect(buildRowsFromDataTokens(['Alice', '10', 'Bob'], 2)).toBeNull();
    expect(buildRowsFromDataTokens(['Alice', '10'], 2)).toBeNull();
    expect(buildRowsFromDataTokens(['Alice', '10', '20', 'Bob'], 2)).toBeNull();
  });
});

describe('orderHeadersFromContext', () => {
  it('reorders headers using the earliest matching projection window in context', () => {
    const rawLines = [
      'SELECT T.ID, T.NAME, T.SCORE FROM STUDENTS T',
      'WHERE T.SCORE = T.ID AND T.NAME = T.ID',
    ];
    expect(orderHeadersFromContext(rawLines, rawLines.length, ['SCORE', 'ID', 'NAME'])).toEqual([
      'ID',
      'NAME',
      'SCORE',
    ]);
  });

  it('handles qualified dot and chevron prefixes within the 8-line lookback window', () => {
    const filler = Array.from({ length: 8 }, (_, idx) => `line ${idx}`);
    const rawLines = [
      'A.ID B>NAME C.DEPT',
      ...filler,
    ];
    // Outside 8-line window -> null
    expect(orderHeadersFromContext(rawLines, rawLines.length, ['DEPT', 'ID', 'NAME'])).toBeNull();

    const recentLines = ['A.ID B>NAME C.DEPT', 'ignored line'];
    expect(orderHeadersFromContext(recentLines, recentLines.length, ['DEPT', 'ID', 'NAME'])).toEqual([
      'ID',
      'NAME',
      'DEPT',
    ]);
  });

  it('returns null when context lacks enough matching header tokens', () => {
    expect(orderHeadersFromContext(['SELECT ID, NAME'], 1, ['ID', 'NAME', 'SCORE'])).toBeNull();
    expect(orderHeadersFromContext(['SELECT ID, ID, ID'], 1, ['ID', 'NAME'])).toBeNull();
  });
});
