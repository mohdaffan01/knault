import { BULLET_LINE_RE, NUMBERED_HEADING_RE, PAGE_DIVIDER_RE } from './pdfBlockHelpers';
import {
  buildRowsFromDataTokens,
  orderHeadersFromContext,
  padRow,
} from './pdfTableRows';

export interface ParsedPdfTable {
  headers: string[];
  rows: string[][];
  nextIndex: number;
  trailingText: string;
}

function splitPipeCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isPipeSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:\-|]+\|?$/.test(trimmed) && trimmed.includes('-') && trimmed.includes('|');
}

function tryParsePipeTable(rawLines: string[], startIndex: number): ParsedPdfTable | null {
  const headerLine = rawLines[startIndex]?.trim() ?? '';
  if (!headerLine.includes('|')) return null;

  const headers = splitPipeCells(headerLine);
  if (headers.length < 2) return null;

  let i = startIndex + 1;
  const hasSeparator = i < rawLines.length && isPipeSeparator(rawLines[i]);
  if (hasSeparator) i += 1;

  const rows: string[][] = [];
  while (i < rawLines.length) {
    const line = rawLines[i].trim();
    if (!line || !line.includes('|')) break;
    const cells = splitPipeCells(line);
    if (cells.length < 2) break;
    rows.push(padRow(cells, headers.length));
    i += 1;
  }

  if (rows.length === 0 || (!hasSeparator && rows.length < 2)) return null;
  return { headers, rows, nextIndex: i, trailingText: '' };
}

function splitAlignedCells(rawLine: string): string[] {
  return rawLine
    .replace(/\u00a0/g, ' ')
    .trim()
    .split(/\t+|\s{2,}/)
    .map((cell) => cell.trim())
    .filter(Boolean);
}

function tryParseAlignedTable(rawLines: string[], startIndex: number): ParsedPdfTable | null {
  const headerCells = splitAlignedCells(rawLines[startIndex] ?? '');
  if (headerCells.length < 2 || headerCells.length > 12) return null;
  if (headerCells.some((c) => c.length > 36 || /[.;!?]$/.test(c))) return null;

  const rows: string[][] = [];
  let i = startIndex + 1;
  while (i < rawLines.length) {
    const raw = rawLines[i];
    if (!raw.trim()) break;
    const cells = splitAlignedCells(raw);
    if (cells.length < 2 || cells.length > headerCells.length + 1) break;
    rows.push(padRow(cells.slice(0, headerCells.length), headerCells.length));
    i += 1;
  }

  if (rows.length < 2) return null;
  return { headers: headerCells, rows, nextIndex: i, trailingText: '' };
}

function parseUppercaseTokens(line: string, min: number, max: number): string[] | null {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  if (tokens.length < min || tokens.length > max) return null;
  const valid = (t: string) => t.length >= 2 && t.length <= 24 && /^[A-Z][A-Z0-9_/#().-]*$/.test(t);
  return tokens.every(valid) ? tokens : null;
}

function isStopLine(line: string): boolean {
  if (!line) return true;
  if (PAGE_DIVIDER_RE.test(line) || BULLET_LINE_RE.test(line) || NUMBERED_HEADING_RE.test(line)) {
    return true;
  }
  const words = line.split(/\s+/);
  if (words.length >= 3) {
    const lowercaseCount = words.filter((w) => /[a-z]/.test(w)).length;
    if (lowercaseCount / words.length >= 0.5) return true;
  }
  return false;
}

function collectDataTokens(
  rawLines: string[],
  startIndex: number,
): { tokens: string[]; nextIndex: number; trailingText: string } {
  const rawTokens: string[] = [];
  let i = startIndex;
  while (i < rawLines.length) {
    const line = rawLines[i].replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
    if (isStopLine(line)) break;
    rawTokens.push(...line.split(' '));
    i += 1;
  }

  const dataCount = rawTokens.filter((t) => !/[a-z]/.test(t)).length;
  if (rawTokens.length === 0 || dataCount / rawTokens.length < 0.7) {
    return { tokens: rawTokens, nextIndex: i, trailingText: '' };
  }

  let cut = rawTokens.length;
  while (
    cut > 0 &&
    /[a-z]/.test(rawTokens[cut - 1]) &&
    !/^(?:null|n\/a|na)$/i.test(rawTokens[cut - 1])
  ) {
    cut -= 1;
  }
  if (cut === rawTokens.length) return { tokens: rawTokens, nextIndex: i, trailingText: '' };
  return {
    tokens: rawTokens.slice(0, cut),
    nextIndex: i,
    trailingText: rawTokens.slice(cut).join(' '),
  };
}

/** Handles wide PDF tables whose tall headers split vertically across 3 lines (e.g., RO/ADD + NAME.../AGE + LL_NO/RESS). */
function tryParseWrappedHeaderTable(rawLines: string[], startIndex: number): ParsedPdfTable | null {
  if (startIndex + 3 >= rawLines.length) return null;
  const topParts = parseUppercaseTokens(rawLines[startIndex] ?? '', 1, 8);
  const middleHeaders = parseUppercaseTokens(rawLines[startIndex + 1] ?? '', 2, 12);
  const bottomParts = parseUppercaseTokens(rawLines[startIndex + 2] ?? '', 1, 8);
  if (!topParts || !middleHeaders || !bottomParts) return null;
  if (topParts.length !== bottomParts.length) return null;

  const rejoined = topParts.map((part, idx) => `${part}${bottomParts[idx]}`);
  const headerBag = [...rejoined, ...middleHeaders];
  if (headerBag.length < 3 || headerBag.length > 12) return null;

  const orderedHeaders =
    orderHeadersFromContext(rawLines, startIndex, headerBag) ?? headerBag;

  const { tokens, nextIndex, trailingText } = collectDataTokens(rawLines, startIndex + 3);
  if (tokens.length < orderedHeaders.length * 2) return null;

  const rows = buildRowsFromDataTokens(tokens, orderedHeaders.length);
  if (!rows) return null;

  return { headers: orderedHeaders, rows, nextIndex, trailingText };
}

function tryParseUppercaseFlatTable(rawLines: string[], startIndex: number): ParsedPdfTable | null {
  const headers = parseUppercaseTokens(rawLines[startIndex] ?? '', 3, 12);
  if (!headers) return null;

  const { tokens, nextIndex, trailingText } = collectDataTokens(rawLines, startIndex + 1);
  if (tokens.length < headers.length * 2) return null;

  const rows = buildRowsFromDataTokens(tokens, headers.length);
  if (!rows) return null;

  return { headers, rows, nextIndex, trailingText };
}

export function tryParsePdfTable(rawLines: string[], startIndex: number): ParsedPdfTable | null {
  return (
    tryParsePipeTable(rawLines, startIndex) ??
    tryParseAlignedTable(rawLines, startIndex) ??
    tryParseWrappedHeaderTable(rawLines, startIndex) ??
    tryParseUppercaseFlatTable(rawLines, startIndex)
  );
}
