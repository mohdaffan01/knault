interface SidebarNavProps {
  activeSection: 'notes' | 'created-notes';
  totalFolders: number;
  totalCreatedNotes: number;
  onSelectNotes: () => void;
  onSelectCreatedNotes: () => void;
  onOpenUpload: () => void;
}

export function SidebarNav({
  activeSection,
  totalFolders,
  totalCreatedNotes,
  onSelectNotes,
  onSelectCreatedNotes,
  onOpenUpload,
}: SidebarNavProps) {
  const navBtnClass = (isActive: boolean) =>
    `w-full flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors border cursor-pointer ${
      isActive
        ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/40 text-indigo-950 dark:text-white'
        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
    }`;

  return (
    <nav className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onOpenUpload}
        title="Upload content (Ctrl+U)"
        className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-400 dark:border-indigo-500/50 bg-indigo-50/70 dark:bg-indigo-500/10 px-4 py-3 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 hover:text-indigo-900 dark:hover:text-white transition-colors cursor-pointer"
      >
        <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12V4m0 0l-4 4m4-4l4 4" />
        </svg>
        <span className="truncate">Upload content</span>
      </button>

      <button
        type="button"
        onClick={onSelectNotes}
        className={navBtnClass(activeSection === 'notes')}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <svg className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
          </svg>
          <span className="truncate">Notes</span>
        </span>
        <span className="shrink-0 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-transparent px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
          {totalFolders}
        </span>
      </button>

      <button
        type="button"
        onClick={onSelectCreatedNotes}
        className={navBtnClass(activeSection === 'created-notes')}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <svg className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="truncate">Created Notes</span>
        </span>
        <span className="shrink-0 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-transparent px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
          {totalCreatedNotes}
        </span>
      </button>
    </nav>
  );
}
