export type PdfBlockData =
  | { kind: 'page-divider'; label: string }
  | { kind: 'heading'; text: string }
  | { kind: 'bullet-list'; items: string[] }
  | { kind: 'ordered-list'; items: Array<{ marker: string; text: string }> }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'paragraph'; text: string };

export const PAGE_DIVIDER_RE = /^━━━\s*(.+?)\s*━━━$/;
export const BULLET_LINE_RE = /^(?:[\uE000-\uF8FF•◦▪▫●■*►▶➤]|-\s+)\s*(.+)$/;
export const ORDERED_LINE_RE = /^(\d+[.)]|[ivxlcdm]+\)|[a-z]\))\s+(.+)$/i;
export const NUMBERED_HEADING_RE = /^\d+(?:\.\d+)*\.\s+[A-Z].{2,85}$/;

const SQL_START_RE =
  /^(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE|COMMIT|ROLLBACK|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|INNER\s+JOIN|LEFT\s+JOIN|RIGHT\s+JOIN|FULL\s+JOIN|VALUES)\b/;

export function normalizeGlyphs(line: string): string {
  return line
    .replace(/[\uE000-\uF8FF]+/g, '• ')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function joinWrappedText(base: string, next: string): string {
  // Rejoin hyphenated word wraps (e.g. "job-" + "type" -> "job-type")
  if (/[A-Za-z]-$/.test(base) && /^[a-z]/.test(next)) {
    return `${base}${next}`;
  }
  return `${base} ${next}`;
}

export function isLikelyHeading(line: string): boolean {
  if (NUMBERED_HEADING_RE.test(line)) return true;
  if (line.length < 3 || line.length > 72) return false;
  if (/[.;,!?]$/.test(line)) return false;
  if (BULLET_LINE_RE.test(line) || ORDERED_LINE_RE.test(line)) return false;
  if (SQL_START_RE.test(line)) return false;

  const words = line.split(/\s+/);
  if (words.length > 9) return false;

  const caps = words.filter((w) => /^[A-Z]/.test(w)).length;
  return words.length >= 2 && caps / words.length >= 0.6;
}

export function isCodeLine(line: string): boolean {
  if (SQL_START_RE.test(line)) return true;
  if (/[;{}]$/.test(line) && line.length < 95) return true;
  return false;
}
