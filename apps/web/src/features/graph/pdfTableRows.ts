export type TokenShape = 'long-num' | 'num' | 'alpha' | 'other';

export function getTokenShape(token: string): TokenShape {
  if (/^\d{7,}$/.test(token)) return 'long-num';
  if (/^\d+(?:\.\d+)?$/.test(token)) return 'num';
  if (/^[A-Za-z][A-Za-z._-]*$/.test(token)) return 'alpha';
  return 'other';
}

export function padRow(cells: string[], colCount: number): string[] {
  if (cells.length >= colCount) return cells.slice(0, colCount);
  return [...cells, ...Array.from({ length: colCount - cells.length }, () => '')];
}

export function inferColumnShapes(completeRows: string[][], colCount: number): Array<TokenShape | null> {
  return Array.from({ length: colCount }, (_, colIdx) => {
    const counts = new Map<TokenShape, number>();
    for (const row of completeRows) {
      const shape = getTokenShape(row[colIdx]);
      counts.set(shape, (counts.get(shape) ?? 0) + 1);
    }
    let best: TokenShape | null = null;
    let bestCount = 0;
    for (const [shape, count] of counts) {
      if (count > bestCount) {
        best = shape;
        bestCount = count;
      }
    }
    return best;
  });
}

export function hasConsistentColumnShapes(rows: string[][], colCount: number): boolean {
  if (rows.length < 2) return false;
  let matchingCols = 0;
  for (let col = 0; col < colCount; col += 1) {
    const counts = new Map<TokenShape, number>();
    for (const row of rows) {
      const shape = getTokenShape(row[col]);
      counts.set(shape, (counts.get(shape) ?? 0) + 1);
    }
    const maxCount = Math.max(...counts.values());
    if (maxCount / rows.length >= 0.75) matchingCols += 1;
  }
  return matchingCols / colCount >= 0.75;
}

export function buildRowsFromSequentialIds(tokens: string[], colCount: number): string[][] | null {
  if (!/^\d{1,4}$/.test(tokens[0] ?? '')) return null;
  const startId = Number(tokens[0]);
  const anchors: number[] = [0];

  let expectedId = startId + 1;
  while (true) {
    const prev = anchors[anchors.length - 1];
    const minIdx = prev + Math.max(2, colCount - 2);
    const maxIdx = Math.min(tokens.length - 1, prev + colCount + 2);
    let found = -1;
    for (let idx = minIdx; idx <= maxIdx; idx += 1) {
      if (tokens[idx] === String(expectedId)) {
        found = idx;
        break;
      }
    }
    if (found === -1) break;
    anchors.push(found);
    expectedId += 1;
  }

  if (anchors.length < 2) return null;

  const segments = anchors.map((start, idx) =>
    tokens.slice(start, idx + 1 < anchors.length ? anchors[idx + 1] : tokens.length),
  );
  const completeRows = segments.filter((seg) => seg.length === colCount);
  const columnShapes =
    completeRows.length > 0 ? inferColumnShapes(completeRows, colCount) : [];

  const pendingStray: string[] = [];
  const trimmedSegments = segments.map((seg) => {
    if (seg.length <= colCount) return seg;
    pendingStray.push(...seg.slice(colCount));
    return seg.slice(0, colCount);
  });

  return trimmedSegments.map((seg) => {
    if (seg.length === colCount) return seg;
    if (columnShapes.length === 0) return padRow(seg, colCount);

    const aligned = Array.from({ length: colCount }, () => '');
    let sIdx = 0;
    for (let c = 0; c < colCount; c += 1) {
      const expected = columnShapes[c];
      const current = seg[sIdx];
      if (current !== undefined && getTokenShape(current) === expected) {
        aligned[c] = current;
        sIdx += 1;
        continue;
      }
      const strayIdx = pendingStray.findIndex((t) => getTokenShape(t) === expected);
      if (strayIdx !== -1) {
        aligned[c] = pendingStray.splice(strayIdx, 1)[0];
        continue;
      }
      if (current !== undefined && c === colCount - 1) {
        aligned[c] = current;
        sIdx += 1;
      }
    }
    return aligned;
  });
}

export function buildRowsFromDataTokens(tokens: string[], colCount: number): string[][] | null {
  const sequential = buildRowsFromSequentialIds(tokens, colCount);
  if (sequential) return sequential;

  if (tokens.length % colCount !== 0) return null;
  const rowCount = tokens.length / colCount;
  if (rowCount < 2) return null;

  const rows: string[][] = [];
  for (let k = 0; k < tokens.length; k += colCount) {
    rows.push(tokens.slice(k, k + colCount));
  }
  return hasConsistentColumnShapes(rows, colCount) ? rows : null;
}

export function orderHeadersFromContext(
  rawLines: string[],
  startIndex: number,
  headerBag: string[],
): string[] | null {
  const target = new Map<string, number>();
  for (const h of headerBag) {
    target.set(h, (target.get(h) ?? 0) + 1);
  }

  const contextLines = rawLines.slice(Math.max(0, startIndex - 8), startIndex).join(' ');
  const candidates = (contextLines.match(/[A-Z][A-Z0-9_]*[.>][A-Z][A-Z0-9_]*|[A-Z][A-Z0-9_]{1,23}/g) ?? [])
    .map((tok) => tok.split(/[.>]/).pop() ?? tok)
    .filter((tok) => target.has(tok));

  if (candidates.length < headerBag.length) return null;

  const total = headerBag.length;
  // Scan forward so the projection list (SELECT / π) wins over trailing WHERE/ON join conditions.
  for (let start = 0; start <= candidates.length - total; start += 1) {
    const window = candidates.slice(start, start + total);
    const counts = new Map<string, number>();
    let ok = true;
    for (const w of window) {
      const next = (counts.get(w) ?? 0) + 1;
      if (next > (target.get(w) ?? 0)) {
        ok = false;
        break;
      }
      counts.set(w, next);
    }
    if (ok && counts.size === target.size) return window;
  }

  return null;
}
