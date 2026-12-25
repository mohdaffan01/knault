import type { NodeContentResponse } from '@knowledge-vault/shared';
import { FormattedPdfContent } from './FormattedPdfContent';

interface GraphNodeContentTabProps {
  nodeContent: NodeContentResponse | null;
  loading: boolean;
  error: string | null;
  showRawText: boolean;
  onToggleRawText: () => void;
  onOpenPageViewer: (pageNumber: number) => void;
}

export function GraphNodeContentTab({
  nodeContent,
  loading,
  error,
  showRawText,
  onToggleRawText,
  onOpenPageViewer,
}: GraphNodeContentTabProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Complete PDF Content
          {nodeContent && nodeContent.totalMatchedPages > 0
            ? ` (${nodeContent.totalMatchedPages} page${nodeContent.totalMatchedPages === 1 ? '' : 's'})`
            : ''}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleRawText}
            className="rounded border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
          >
            {showRawText ? 'Formatted' : 'Raw'}
          </button>
          {nodeContent?.pageRange && (
            <button
              type="button"
              onClick={() => onOpenPageViewer(nodeContent.pageRange!.start)}
              className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Page Viewer →
            </button>
          )}
        </div>
      </div>

      {loading && (
        <p className="text-xs text-slate-500">Loading full verbatim content from PDF…</p>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {!loading && !error && nodeContent && (
        nodeContent.sectionContent ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-4">
            {showRawText ? (
              <pre className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words font-sans">
                {nodeContent.sectionContent}
              </pre>
            ) : (
              <FormattedPdfContent text={nodeContent.sectionContent} />
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No extracted text linked for this node yet.</p>
        )
      )}
    </div>
  );
}
