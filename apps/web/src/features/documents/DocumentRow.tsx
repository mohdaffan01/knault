import type { VaultDocument } from '@knowledge-vault/shared';
import { formatFileSize, formatShortDate, getFileBadge } from '../../lib/format';

interface DocumentRowProps {
  doc: VaultDocument;
  onRequestDelete: (doc: VaultDocument) => void;
}

export function DocumentRow({ doc, onRequestDelete }: DocumentRowProps) {
  const badge = getFileBadge(doc.name);
  const statusClass =
    doc.status === 'ready'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : doc.status === 'failed'
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-4 py-3.5 shadow-sm dark:shadow-none">
      <div className="flex items-center gap-3 min-w-0">
        <span className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold ${badge.className}`}>
          {badge.label}
        </span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
            {doc.name}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {formatFileSize(doc.size)}
            {typeof doc.pageCount === 'number' && ` • ${doc.pageCount} pages`}
            {typeof doc.chunkCount === 'number' && ` • ${doc.chunkCount} chunks`}
            {' • Added '}
            {formatShortDate(doc.uploadedAt)}
          </div>
          {doc.errorMessage && (
            <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
              {doc.errorMessage}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusClass}`}>
          {doc.status}
        </span>
        <button
          type="button"
          onClick={() => onRequestDelete(doc)}
          className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
          aria-label={`Remove ${doc.name}`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
