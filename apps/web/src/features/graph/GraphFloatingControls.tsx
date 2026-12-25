import type { FormEvent } from 'react';

const FLOATING_BTN =
  'shrink-0 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm backdrop-blur-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';

interface GraphFloatingControlsProps {
  sidebarCollapsed: boolean;
  panelHidden: boolean;
  searchQuery: string;
  isSearching: boolean;
  onBack: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: (e: FormEvent) => void;
  onShowPanel: () => void;
}

export function GraphFloatingControls({
  sidebarCollapsed,
  panelHidden,
  searchQuery,
  isSearching,
  onBack,
  onExpandAll,
  onCollapseAll,
  onSearchQueryChange,
  onSearchSubmit,
  onShowPanel,
}: GraphFloatingControlsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className={`absolute top-3 z-20 inline-flex items-center gap-1.5 ${FLOATING_BTN} ${
          sidebarCollapsed ? 'left-14' : 'left-3'
        }`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      <div className="pointer-events-none absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-1.5 max-w-[calc(100%-8rem)]">
        <button type="button" onClick={onExpandAll} className={`pointer-events-auto ${FLOATING_BTN}`}>
          Expand All
        </button>
        <button type="button" onClick={onCollapseAll} className={`pointer-events-auto ${FLOATING_BTN}`}>
          Collapse
        </button>
        <form onSubmit={onSearchSubmit} className="pointer-events-auto flex items-center gap-1.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search PDF chunks..."
            className="w-36 xl:w-48 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 shadow-sm backdrop-blur-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSearching ? '…' : 'Search'}
          </button>
        </form>

        {panelHidden && (
          <button
            type="button"
            onClick={onShowPanel}
            title="Show notes panel"
            className={`pointer-events-auto inline-flex items-center gap-1 ${FLOATING_BTN}`}
          >
            Notes
          </button>
        )}
      </div>
    </>
  );
}
