import type { FormEvent } from 'react';
import type { DocumentPageResponse } from '../../lib/api';
import { FormattedPdfContent } from './FormattedPdfContent';

interface GraphPagesTabProps {
  selectedDocId: string | null;
  totalGraphPages?: number;
  browsePageNum: number;
  pageInput: string;
  rawPage: DocumentPageResponse | null;
  loading: boolean;
  error: string | null;
  showRawText: boolean;
  onPageInputChange: (value: string) => void;
  onPageJump: (e: FormEvent) => void;
  onGoToPage: (pageNumber: number) => void;
}

export function GraphPagesTab({
  selectedDocId,
  totalGraphPages,
  browsePageNum,
  pageInput,
  rawPage,
  loading,
  error,
  showRawText,
  onPageInputChange,
  onPageJump,
  onGoToPage,
}: GraphPagesTabProps) {
  if (!selectedDocId) {
    return (
      <div className="space-y-3">
        <p className="text-xs text-slate-500">No source PDF linked to this node.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={browsePageNum <= 1}
            onClick={() => onGoToPage(Math.max(1, browsePageNum - 1))}
            className="rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs disabled:opacity-40 cursor-pointer"
          >
            ← Prev
          </button>
          <form onSubmit={onPageJump} className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={rawPage?.totalPages ?? totalGraphPages ?? undefined}
              value={pageInput}
              onChange={(e) => onPageInputChange(e.target.value)}
              className="w-14 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-center"
            />
            <span className="text-[11px] text-slate-500">
              / {rawPage?.totalPages ?? totalGraphPages ?? '?'}
            </span>
          </form>
          <button
            type="button"
            disabled={rawPage ? browsePageNum >= rawPage.totalPages : false}
            onClick={() => onGoToPage(browsePageNum + 1)}
            className="rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs disabled:opacity-40 cursor-pointer"
          >
            Next →
          </button>
        </div>
      </div>

      {loading && <p className="text-xs text-slate-500">Loading page {browsePageNum}…</p>}
      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      {!loading && !error && rawPage && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-4">
          {showRawText ? (
            <pre className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words font-sans">
              {rawPage.text}
            </pre>
          ) : (
            <FormattedPdfContent text={rawPage.text} />
          )}
        </div>
      )}
    </div>
  );
}
