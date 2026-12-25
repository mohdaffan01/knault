import { formatFileSize, getFileBadge } from '../../lib/format';

interface UploadFileListProps {
  files: File[];
  onRemove: (index: number) => void;
}

export function UploadFileList({ files, onRemove }: UploadFileListProps) {
  if (files.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
        Selected files ({files.length})
      </div>
      <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
        {files.map((file, idx) => {
          const badge = getFileBadge(file.name);
          return (
            <li
              key={`${file.name}-${file.size}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 text-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                  {badge.label}
                </span>
                <span className="truncate text-slate-800 dark:text-slate-200">
                  {file.name}
                </span>
                <span className="shrink-0 text-xs text-slate-500">
                  {formatFileSize(file.size)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="shrink-0 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                aria-label={`Remove ${file.name}`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
