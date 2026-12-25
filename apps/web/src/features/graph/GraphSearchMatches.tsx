import type { RagSearchMatch } from '../../lib/api';

interface GraphSearchMatchesProps {
  results: RagSearchMatch[];
  onClear: () => void;
  onOpenPage: (pageNumber: number) => void;
}

export function GraphSearchMatches({
  results,
  onClear,
  onOpenPage,
}: GraphSearchMatchesProps) {
  return (
    <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Search Matches ({results.length})
        </h3>
        <button
          type="button"
          onClick={onClear}
          className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          Clear
        </button>
      </div>
      {results.length === 0 ? (
        <p className="text-xs text-slate-500">No matching chunks found.</p>
      ) : (
        results.map((match) => (
          <button
            key={match.id}
            type="button"
            onClick={() => onOpenPage(match.metadata.pageNumber)}
            className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-xs hover:border-indigo-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                {match.metadata.documentName}
              </span>
              <span className="shrink-0 ml-2 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                p. {match.metadata.pageNumber}
              </span>
            </div>
            <p className="mt-1 text-slate-600 dark:text-slate-400 line-clamp-3">
              {match.text}
            </p>
          </button>
        ))
      )}
    </div>
  );
}
