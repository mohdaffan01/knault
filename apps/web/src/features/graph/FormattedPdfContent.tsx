import { useMemo } from 'react';
import type { ReactNode } from 'react';

type Block =
  | { kind: 'page-divider'; label: string }
  | { kind: 'heading'; text: string }
  | { kind: 'bullet-list'; items: string[] }
  | { kind: 'ordered-list'; items: Array<{ marker: string; text: string }> }
  | { kind: 'code'; lines: string[] }
  | { kind: 'paragraph'; text: string };

const PAGE_DIVIDER_RE = /^━━━\s*(.+?)\s*━━━$/;
const BULLET_LINE_RE = /^(?:[\uE000-\uF8FF•◦▪▫●■*►▶➤]|-\s+)\s*(.+)$/;
const ORDERED_LINE_RE = /^(\d+[.)]|[ivxlcdm]+\)|[a-z]\))\s+(.+)$/i;
const SQL_START_RE =
  /^(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE|COMMIT|ROLLBACK|FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|INNER\s+JOIN|LEFT\s+JOIN|RIGHT\s+JOIN|FULL\s+JOIN|VALUES)\b/;
const NUMBERED_HEADING_RE = /^\d+(?:\.\d+)*\.\s+[A-Z].{2,85}$/;

function normalizeGlyphs(line: string): string {
  return line
    .replace(/[\uE000-\uF8FF]+/g, '• ')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function joinWrappedText(base: string, next: string): string {
  // Rejoin hyphenated word wraps (e.g. "job-" + "type" -> "job-type")
  if (/[A-Za-z]-$/.test(base) && /^[a-z]/.test(next)) {
    return `${base}${next}`;
  }
  return `${base} ${next}`;
}

function isLikelyHeading(line: string): boolean {
  if (NUMBERED_HEADING_RE.test(line)) return true;
  if (line.length < 3 || line.length > 72) return false;
  if (/[.;,!?]$/.test(line)) return false;
  if (BULLET_LINE_RE.test(line) || ORDERED_LINE_RE.test(line)) return false;
  if (SQL_START_RE.test(line)) return false;

  const words = line.split(/\s+/);
  if (words.length > 9) return false;

  // Title-like short line without sentence verb ending
  const caps = words.filter((w) => /^[A-Z]/.test(w)).length;
  return words.length >= 2 && caps / words.length >= 0.6;
}

function isCodeLine(line: string): boolean {
  if (SQL_START_RE.test(line)) return true;
  if (/[;{}]$/.test(line) && line.length < 95) return true;
  return false;
}

function parsePdfBlocks(rawText: string): Block[] {
  const rawLines = rawText.split('\n');
  const blocks: Block[] = [];

  let currentParagraph = '';
  let currentBullets: string[] = [];
  let currentOrdered: Array<{ marker: string; text: string }> = [];
  let currentCode: string[] = [];

  const flushParagraph = () => {
    if (currentParagraph.trim()) {
      blocks.push({ kind: 'paragraph', text: currentParagraph.trim() });
      currentParagraph = '';
    }
  };
  const flushBullets = () => {
    if (currentBullets.length > 0) {
      blocks.push({ kind: 'bullet-list', items: currentBullets });
      currentBullets = [];
    }
  };
  const flushOrdered = () => {
    if (currentOrdered.length > 0) {
      blocks.push({ kind: 'ordered-list', items: currentOrdered });
      currentOrdered = [];
    }
  };
  const flushCode = () => {
    if (currentCode.length > 0) {
      blocks.push({ kind: 'code', lines: currentCode });
      currentCode = [];
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushBullets();
    flushOrdered();
    flushCode();
  };

  for (const rawLine of rawLines) {
    const line = normalizeGlyphs(rawLine);

    if (!line) {
      // Blank line ends paragraphs/code cleanly
      flushParagraph();
      flushCode();
      continue;
    }

    // Page divider ("━━━ Page 1 (dbms.pdf) ━━━")
    const pageMatch = line.match(PAGE_DIVIDER_RE);
    if (pageMatch) {
      flushAll();
      blocks.push({ kind: 'page-divider', label: pageMatch[1].trim() });
      continue;
    }

    // Bullet item (also catches Private Use Area squares like \uF0B7!)
    const bulletMatch = line.match(BULLET_LINE_RE);
    if (bulletMatch) {
      flushParagraph();
      flushOrdered();
      flushCode();
      currentBullets.push(bulletMatch[1].trim());
      continue;
    }

    // Numbered heading (e.g., "1. All about DBMS", "10.2. SQL | Join")
    if (NUMBERED_HEADING_RE.test(line)) {
      flushAll();
      blocks.push({ kind: 'heading', text: line });
      continue;
    }

    // Ordered / roman list item ("1) Data Definition Language", "i) INNER JOIN")
    const orderedMatch = line.match(ORDERED_LINE_RE);
    if (orderedMatch) {
      flushParagraph();
      flushBullets();
      flushCode();
      currentOrdered.push({
        marker: orderedMatch[1],
        text: orderedMatch[2].trim(),
      });
      continue;
    }

    // SQL / code line
    if (isCodeLine(line)) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      currentCode.push(line);
      continue;
    }

    // Short standalone heading line (when not in middle of a wrapped sentence)
    const inSentence =
      (currentBullets.length > 0 &&
        !/[.!?:]$/.test(currentBullets[currentBullets.length - 1])) ||
      (currentParagraph.length > 0 && !/[.!?:]$/.test(currentParagraph));

    if (!inSentence && isLikelyHeading(line)) {
      flushAll();
      blocks.push({ kind: 'heading', text: line });
      continue;
    }

    // Continuation of active bullet item (smoothly reflow wrapped PDF lines!)
    if (currentBullets.length > 0) {
      const lastIdx = currentBullets.length - 1;
      // Start a normal paragraph only after a finished sentence if the line looks like a brand-new prose block
      const prevEndsSentence = /[.!?]$/.test(currentBullets[lastIdx]);
      if (
        prevEndsSentence &&
        /^(A|An|The|In|For Example|Note|Consider|Here)\s+/i.test(line) &&
        currentBullets[lastIdx].length > 90
      ) {
        flushBullets();
        currentParagraph = line;
      } else {
        currentBullets[lastIdx] = joinWrappedText(currentBullets[lastIdx], line);
      }
      continue;
    }

    // Continuation of active ordered item
    if (currentOrdered.length > 0) {
      const lastIdx = currentOrdered.length - 1;
      const prevEndsSentence = /[.!?]$/.test(currentOrdered[lastIdx].text);
      if (prevEndsSentence && line.length > 45 && /^[A-Z]/.test(line)) {
        flushOrdered();
        currentParagraph = line;
      } else {
        currentOrdered[lastIdx].text = joinWrappedText(
          currentOrdered[lastIdx].text,
          line,
        );
      }
      continue;
    }

    // Regular paragraph line (merge hard-wrapped PDF lines smoothly!)
    flushCode();
    if (!currentParagraph) {
      currentParagraph = line;
    } else if (/[.!?]$/.test(currentParagraph) && currentParagraph.length > 260) {
      flushParagraph();
      currentParagraph = line;
    } else {
      currentParagraph = joinWrappedText(currentParagraph, line);
    }
  }

  flushAll();
  return blocks;
}

/** Bolds the lead-in term before ":" (e.g., "Data modeling: A DBMS provides...") */
function renderWithLeadInBold(text: string): ReactNode {
  const colonIdx = text.indexOf(':');
  if (colonIdx > 1 && colonIdx <= 42) {
    const label = text.slice(0, colonIdx).trim();
    const rest = text.slice(colonIdx + 1).trim();
    if (rest && label.split(/\s+/).length <= 6 && !/^https?$/i.test(label)) {
      return (
        <>
          <strong className="font-semibold text-slate-900 dark:text-white">
            {label}:
          </strong>{' '}
          {rest}
        </>
      );
    }
  }
  return text;
}

interface FormattedPdfContentProps {
  text: string;
}

export function FormattedPdfContent({ text }: FormattedPdfContentProps) {
  const blocks = useMemo(() => parsePdfBlocks(text), [text]);

  return (
    <div className="space-y-3 text-[13px] leading-[1.68] text-slate-700 dark:text-slate-200">
      {blocks.map((block, idx) => {
        if (block.kind === 'page-divider') {
          return (
            <div
              key={idx}
              className="flex items-center gap-2 pt-2 first:pt-0"
            >
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="shrink-0 rounded-full border border-indigo-500/25 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-700 dark:text-indigo-300">
                {block.label}
              </span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>
          );
        }

        if (block.kind === 'heading') {
          return (
            <h4
              key={idx}
              className="pt-2 first:pt-0 text-[13.5px] font-semibold tracking-tight text-slate-900 dark:text-white"
            >
              {block.text}
            </h4>
          );
        }

        if (block.kind === 'bullet-list') {
          return (
            <ul key={idx} className="space-y-2 pl-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2.5">
                  <span
                    className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    {renderWithLeadInBold(item)}
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.kind === 'ordered-list') {
          return (
            <ol key={idx} className="space-y-2 pl-0.5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-2.5">
                  <span className="mt-[2px] shrink-0 rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {item.marker}
                  </span>
                  <span className="min-w-0 flex-1">
                    {renderWithLeadInBold(item.text)}
                  </span>
                </li>
              ))}
            </ol>
          );
        }

        if (block.kind === 'code') {
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-3 text-[11.5px] leading-relaxed font-mono"
            >
              {block.lines.join('\n')}
            </pre>
          );
        }

        return (
          <p key={idx} className="text-slate-700 dark:text-slate-300">
            {renderWithLeadInBold(block.text)}
          </p>
        );
      })}
    </div>
  );
}
