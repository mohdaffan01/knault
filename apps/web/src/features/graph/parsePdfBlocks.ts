import {
  BULLET_LINE_RE,
  NUMBERED_HEADING_RE,
  ORDERED_LINE_RE,
  PAGE_DIVIDER_RE,
  isCodeLine,
  isLikelyHeading,
  joinWrappedText,
  normalizeGlyphs,
} from './pdfBlockHelpers';
import type { PdfBlockData } from './pdfBlockHelpers';
import { tryParsePdfTable } from './parsePdfTable';

export function parsePdfBlocks(rawText: string): PdfBlockData[] {
  const rawLines = rawText.split('\n');
  const blocks: PdfBlockData[] = [];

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

  for (let i = 0; i < rawLines.length; i += 1) {
    const rawLine = rawLines[i];
    const line = normalizeGlyphs(rawLine);

    if (!line) {
      flushParagraph();
      flushCode();
      continue;
    }

    const pageMatch = line.match(PAGE_DIVIDER_RE);
    if (pageMatch) {
      flushAll();
      blocks.push({ kind: 'page-divider', label: pageMatch[1].trim() });
      continue;
    }

    const table = tryParsePdfTable(rawLines, i);
    if (table) {
      flushAll();
      blocks.push({ kind: 'table', headers: table.headers, rows: table.rows });
      if (table.trailingText) {
        const trailing = table.trailingText;
        blocks.push(
          isLikelyHeading(trailing)
            ? { kind: 'heading', text: trailing }
            : { kind: 'paragraph', text: trailing },
        );
      }
      i = table.nextIndex - 1;
      continue;
    }

    const bulletMatch = line.match(BULLET_LINE_RE);
    if (bulletMatch) {
      flushParagraph();
      flushOrdered();
      flushCode();
      currentBullets.push(bulletMatch[1].trim());
      continue;
    }

    if (NUMBERED_HEADING_RE.test(line)) {
      flushAll();
      blocks.push({ kind: 'heading', text: line });
      continue;
    }

    const orderedMatch = line.match(ORDERED_LINE_RE);
    if (orderedMatch) {
      flushParagraph();
      flushBullets();
      flushCode();
      currentOrdered.push({ marker: orderedMatch[1], text: orderedMatch[2].trim() });
      continue;
    }

    if (isCodeLine(line)) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      currentCode.push(line);
      continue;
    }

    const inSentence =
      (currentBullets.length > 0 &&
        !/[.!?:]$/.test(currentBullets[currentBullets.length - 1])) ||
      (currentParagraph.length > 0 && !/[.!?:]$/.test(currentParagraph));

    if (!inSentence && isLikelyHeading(line)) {
      flushAll();
      blocks.push({ kind: 'heading', text: line });
      continue;
    }

    if (currentBullets.length > 0) {
      const lastIdx = currentBullets.length - 1;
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

    if (currentOrdered.length > 0) {
      const lastIdx = currentOrdered.length - 1;
      const prevEndsSentence = /[.!?]$/.test(currentOrdered[lastIdx].text);
      if (prevEndsSentence && line.length > 45 && /^[A-Z]/.test(line)) {
        flushOrdered();
        currentParagraph = line;
      } else {
        currentOrdered[lastIdx].text = joinWrappedText(currentOrdered[lastIdx].text, line);
      }
      continue;
    }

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
