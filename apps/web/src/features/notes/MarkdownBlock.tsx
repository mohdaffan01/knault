import type { ReactNode } from 'react';
import type { MdBlock } from './parseMarkdown';

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[12px] font-mono text-indigo-700 dark:text-indigo-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function MarkdownBlock({ block }: { block: MdBlock }) {
  if (block.kind === 'heading') {
    if (block.level === 1) {
      return (
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white pt-1">
          {renderInline(block.text)}
        </h1>
      );
    }
    if (block.level === 2) {
      return (
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white pt-2">
          {renderInline(block.text)}
        </h2>
      );
    }
    return (
      <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 pt-1">
        {renderInline(block.text)}
      </h3>
    );
  }

  if (block.kind === 'code') {
    return (
      <pre className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-4 text-xs leading-relaxed font-mono">
        {block.lines.join('\n')}
      </pre>
    );
  }

  if (block.kind === 'blockquote') {
    return (
      <blockquote className="border-l-2 border-indigo-500/60 bg-indigo-500/5 px-4 py-2 text-xs text-slate-600 dark:text-slate-300 space-y-1 rounded-r-lg">
        {block.lines.map((line, lIdx) => (
          <p key={lIdx}>{renderInline(line)}</p>
        ))}
      </blockquote>
    );
  }

  if (block.kind === 'ul') {
    return (
      <ul className="space-y-1.5 pl-1">
        {block.items.map((item, iIdx) => (
          <li key={iIdx} className="flex items-start gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-indigo-400" />
            <span className="min-w-0 flex-1">{renderInline(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.kind === 'ol') {
    return (
      <ol className="space-y-1.5 list-decimal pl-5">
        {block.items.map((item, iIdx) => (
          <li key={iIdx}>{renderInline(item)}</li>
        ))}
      </ol>
    );
  }

  if (block.kind === 'table') {
    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white">
            <tr>
              {block.headers.map((h, hIdx) => (
                <th key={hIdx} className="px-3 py-2 font-semibold">
                  {renderInline(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {block.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2">
                    {renderInline(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return <p>{renderInline(block.text)}</p>;
}
