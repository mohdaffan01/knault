import { useMemo } from 'react';
import { PdfBlock } from './PdfBlock';
import { parsePdfBlocks } from './parsePdfBlocks';

interface FormattedPdfContentProps {
  text: string;
}

export function FormattedPdfContent({ text }: FormattedPdfContentProps) {
  const blocks = useMemo(() => parsePdfBlocks(text), [text]);

  return (
    <div className="space-y-3 text-[13px] leading-[1.68] text-slate-700 dark:text-slate-200">
      {blocks.map((block, idx) => (
        <PdfBlock key={idx} block={block} />
      ))}
    </div>
  );
}
