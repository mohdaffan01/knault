import type { KnowledgeNode } from '@knowledge-vault/shared';

interface GraphSummaryTabProps {
  node: KnowledgeNode;
  onOpenPage: (pageNumber: number) => void;
}

export function GraphSummaryTab({ node, onOpenPage }: GraphSummaryTabProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
          Document-Only Summary
        </h3>
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {node.summary}
        </p>
      </div>

      {node.keywords.length > 0 && (
        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
            Keywords
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {node.keywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-700 dark:text-slate-300"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {node.references.length > 0 && (
        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
            PDF Page References
          </h3>
          <div className="space-y-2">
            {node.references.map((ref, idx) => (
              <button
                key={`${ref.pageNumber}-${idx}`}
                type="button"
                onClick={() => onOpenPage(ref.pageNumber)}
                className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 text-xs hover:border-indigo-400 transition-colors cursor-pointer"
              >
                <span className="inline-block rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Page {ref.pageNumber}
                </span>
                <p className="mt-1 text-slate-600 dark:text-slate-400 line-clamp-3">
                  {ref.snippet}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
