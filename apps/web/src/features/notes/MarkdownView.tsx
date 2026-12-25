import { useMemo } from 'react';
import { MarkdownBlock } from './MarkdownBlock';
import { parseMarkdown } from './parseMarkdown';

export function MarkdownView({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown]);

  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
      {blocks.map((block, idx) => (
        <MarkdownBlock key={idx} block={block} />
      ))}
    </div>
  );
}
