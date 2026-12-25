interface SidebarFooterProps {
  totalFolders: number;
  totalFiles: number;
  quotaExceeded: boolean;
  onOpenSettings: () => void;
  onLogout?: () => void;
}

export function SidebarFooter({
  totalFolders,
  totalFiles,
  quotaExceeded,
  onOpenSettings,
  onLogout,
}: SidebarFooterProps) {
  return (
    <div className="mt-auto flex flex-col gap-2">
      <button
        type="button"
        onClick={onOpenSettings}
        title="Settings (Ctrl+,)"
        className="w-full flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/40 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
      >
        <svg className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="truncate">Settings</span>
        {quotaExceeded && (
          <span
            className="ml-auto rounded-full bg-rose-500/15 border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300"
            title="API quota / rate limit reached"
          >
            Quota
          </span>
        )}
      </button>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/50 p-3.5 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center justify-between">
          <span>Folders</span>
          <span className="font-medium text-slate-900 dark:text-slate-200">{totalFolders}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span>Total Files</span>
          <span className="font-medium text-slate-900 dark:text-slate-200">{totalFiles}</span>
        </div>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Log out
          </button>
        )}
      </div>
    </div>
  );
}
