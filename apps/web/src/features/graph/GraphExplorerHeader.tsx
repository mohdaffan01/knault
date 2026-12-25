export type ExplorerTab = 'full' | 'summary' | 'pages' | 'sticky';

interface GraphExplorerHeaderProps {
  nodeLabel: string;
  isCompleted: boolean;
  isMakingNotes: boolean;
  stickyCount: number;
  activeTab: ExplorerTab;
  makeNotesError: string | null;
  createdNoteFeedback: { noteId: string; filename: string } | null;
  onHidePanel: () => void;
  onOpenMakeNotes: () => void;
  onToggleCompleted: () => void;
  onOpenCreatedNotes: (noteId: string) => void;
  onSelectTab: (tab: ExplorerTab) => void;
}

export function GraphExplorerHeader({
  nodeLabel,
  isCompleted,
  isMakingNotes,
  stickyCount,
  activeTab,
  makeNotesError,
  createdNoteFeedback,
  onHidePanel,
  onOpenMakeNotes,
  onToggleCompleted,
  onOpenCreatedNotes,
  onSelectTab,
}: GraphExplorerHeaderProps) {
  const tabs: Array<[ExplorerTab, string]> = [
    ['full', 'Notes'],
    ['sticky', stickyCount > 0 ? `Sticky (${stickyCount})` : 'Sticky'],
    ['summary', 'Summary'],
    ['pages', 'Pages'],
  ];

  return (
    <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-snug min-w-0">
          {nodeLabel}
        </h2>
        <button
          type="button"
          onClick={onHidePanel}
          title="Hide notes panel"
          aria-label="Hide notes panel"
          className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M6 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenMakeNotes}
          disabled={isMakingNotes}
          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {isMakingNotes ? 'Creating…' : 'Make Notes'}
        </button>
        <button
          type="button"
          onClick={onToggleCompleted}
          title={isCompleted ? 'Unmark as read' : 'Mark node as read'}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
            isCompleted
              ? 'border-emerald-500/60 bg-emerald-600 text-white hover:bg-emerald-500'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300'
          }`}
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          {isCompleted ? 'Read' : 'Mark Read'}
        </button>
      </div>

      {makeNotesError && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
          {makeNotesError}
        </div>
      )}

      {createdNoteFeedback && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-200">
          <span className="truncate">Saved & downloaded {createdNoteFeedback.filename}</span>
          <button
            type="button"
            onClick={() => onOpenCreatedNotes(createdNoteFeedback.noteId)}
            className="shrink-0 font-semibold underline cursor-pointer"
          >
            Open
          </button>
        </div>
      )}

      <div className="flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-0.5 text-[11px]">
        {tabs.map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => onSelectTab(tab)}
            className={`flex-1 rounded-md py-1.5 font-medium transition-colors cursor-pointer ${
              activeTab === tab
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
