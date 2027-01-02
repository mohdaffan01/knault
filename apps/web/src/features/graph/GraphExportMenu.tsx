import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { Edge } from '@xyflow/react';
import type { KnowledgeGraph } from '@knowledge-vault/shared';
import { exportGraphAsHtml, exportGraphAsPng } from './exportGraph';
import type { FlowTreeNode } from './TreeNode';

interface GraphExportMenuProps {
  graph: KnowledgeGraph;
  flowNodes: FlowTreeNode[];
  flowEdges: Edge[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/**
 * Download button with an HTML/PNG menu. Escape closes the open menu and returns focus to the
 * button; it sits outside <ReactFlow>, so the graph's own key handler never sees that key (#67).
 */
export function GraphExportMenu({
  graph,
  flowNodes,
  flowEdges,
  isOpen,
  onToggle,
  onClose,
}: GraphExportMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const handleKeyDown = (event: KeyboardEvent) => {
    if (!isOpen || event.key !== 'Escape') return;
    if (document.querySelector('[aria-modal="true"]')) return;
    event.preventDefault();
    onClose();
    buttonRef.current?.focus();
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className="absolute top-12 right-3 z-20 flex flex-col items-end"
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={onToggle}
        title="Download graph (HTML / PNG)"
        aria-label="Download graph"
        aria-expanded={isOpen}
        className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm backdrop-blur-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V4" />
        </svg>
      </button>

      {isOpen && (
        <div className="mt-1.5 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-1.5 shadow-xl backdrop-blur-sm">
          <button
            type="button"
            onClick={() => {
              exportGraphAsHtml(graph);
              onClose();
            }}
            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <span className="rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold">
              HTML
            </span>
            <span>Download HTML</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportGraphAsPng(graph, flowNodes, flowEdges);
              onClose();
            }}
            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <span className="rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold">
              PNG
            </span>
            <span>Download PNG</span>
          </button>
        </div>
      )}
    </div>
  );
}
