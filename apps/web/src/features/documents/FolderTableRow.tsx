import type { SubjectFolder } from '@knowledge-vault/shared';
import { formatShortDate } from '../../lib/format';

export interface ProcessingInfo {
  startedAt: number;
  estimatedSec: number;
}

interface FolderTableRowProps {
  folder: SubjectFolder;
  processing?: ProcessingInfo;
  now: number;
  onSelect: (folderId: string) => void;
  onOpenGraph: (folderId: string) => void;
}

function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function FolderTableRow({
  folder,
  processing,
  now,
  onSelect,
  onOpenGraph,
}: FolderTableRowProps) {
  const hasFiles = folder.documents.length > 0;
  const elapsedSec = processing
    ? Math.max(0, Math.floor((now - processing.startedAt) / 1000))
    : 0;
  const remainingSec = processing ? processing.estimatedSec - elapsedSec : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(folder.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(folder.id);
        }
      }}
      className="group grid grid-cols-[minmax(0,2fr)_130px_110px_130px] items-center gap-4 px-6 md:px-8 py-3 text-left transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-800/50 cursor-pointer"
    >
      <div className="flex items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 truncate transition-colors">
              {folder.name}
            </div>
            {folder.description && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {folder.description}
              </div>
            )}
          </div>
        </div>

        {processing && (
          <span
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-200 tabular-nums"
            title={`Estimated ~${processing.estimatedSec}s total`}
          >
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500/30 border-t-indigo-600 dark:border-t-indigo-300" />
            {remainingSec > 0
              ? `${formatDuration(elapsedSec)} · ~${remainingSec}s left`
              : `${formatDuration(elapsedSec)} · Finalizing…`}
          </span>
        )}
      </div>

      <div>
        <button
          type="button"
          disabled={!hasFiles}
          onClick={(e) => {
            e.stopPropagation();
            onOpenGraph(folder.id);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-indigo-400/50 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <circle cx="12" cy="12" r="2.2" />
            <circle cx="5.5" cy="6.5" r="1.8" />
            <circle cx="18.5" cy="6.5" r="1.8" />
            <circle cx="6.5" cy="18" r="1.8" />
            <circle cx="18" cy="17.5" r="1.8" />
            <path strokeLinecap="round" d="M10.4 10.6L6.9 7.7M13.6 10.6l3.5-2.9M10.6 13.6l-2.8 3M13.6 13.5l3 2.7" />
          </svg>
          Graph
        </button>
      </div>

      <div className="text-xs text-slate-600 dark:text-slate-300">
        {folder.documents.length} File{folder.documents.length === 1 ? '' : 's'}
      </div>

      <div className="text-right text-xs text-slate-500 dark:text-slate-400">
        {formatShortDate(folder.createdAt)}
      </div>
    </div>
  );
}
