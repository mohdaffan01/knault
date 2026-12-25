import type { ReactNode } from 'react';
import type { PdfBlockData } from './pdfBlockHelpers';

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

export function PdfBlock({ block }: { block: PdfBlockData }) {
  if (block.kind === 'page-divider') {
    return (
      <div className="flex items-center gap-2 pt-2 first:pt-0">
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
      <h4 className="pt-2 first:pt-0 text-[13.5px] font-semibold tracking-tight text-slate-900 dark:text-white">
        {block.text}
      </h4>
    );
  }

  if (block.kind === 'bullet-list') {
    return (
      <ul className="space-y-2 pl-1">
        {block.items.map((item, itemIdx) => (
          <li key={itemIdx} className="flex items-start gap-2.5">
            <span
              className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">{renderWithLeadInBold(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.kind === 'ordered-list') {
    return (
      <ol className="space-y-2 pl-0.5">
        {block.items.map((item, itemIdx) => (
          <li key={itemIdx} className="flex items-start gap-2.5">
            <span className="mt-[2px] shrink-0 rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              {item.marker}
            </span>
            <span className="min-w-0 flex-1">{renderWithLeadInBold(item.text)}</span>
          </li>
        ))}
      </ol>
    );
  }

  if (block.kind === 'code') {
    return (
      <pre className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-3 text-[11.5px] leading-relaxed font-mono">
        {block.lines.join('\n')}
      </pre>
    );
  }

  return (
    <p className="text-slate-700 dark:text-slate-300">
      {renderWithLeadInBold(block.text)}
    </p>
  );
}
