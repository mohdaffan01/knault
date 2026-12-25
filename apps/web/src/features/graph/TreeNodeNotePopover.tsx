import type { StickyNote } from '@knowledge-vault/shared';
import { POPOVER_NOTE_COLORS } from './treeNodeTheme';

interface TreeNodeNotePopoverProps {
  nodeId: string;
  notes: StickyNote[];
  isOpen: boolean;
  onToggle: (nodeId: string) => void;
  onClose: () => void;
}

export function TreeNodeNotePopover({
  nodeId,
  notes,
  isOpen,
  onToggle,
  onClose,
}: TreeNodeNotePopoverProps) {
  const noteCount = notes.length;
  if (noteCount === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(nodeId);
        }}
        title={`${noteCount} sticky note${noteCount === 1 ? '' : 's'} — click to view`}
        className="nodrag nopan absolute -top-2.5 -right-2 z-20 inline-flex items-center gap-0.5 rounded-full border border-amber-400/70 bg-amber-100 dark:bg-amber-400/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-950 shadow-sm hover:scale-105 transition-transform cursor-pointer"
      >
        <svg className="h-2.5 w-2.5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h7l5-5V5a2 2 0 00-2-2H4zm7 9V5h3v6h-2a1 1 0 00-1 1z" />
        </svg>
        {noteCount}
      </button>

      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="nodrag nopan nowheel absolute left-[calc(100%+10px)] -top-2 z-50 w-60 max-h-64 overflow-y-auto space-y-1.5 rounded-xl border border-slate-300/80 dark:border-slate-600/80 bg-white/95 dark:bg-slate-900/95 p-2 shadow-xl backdrop-blur-sm"
        >
          <div className="flex items-center justify-between px-1 pb-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Sticky Notes ({noteCount})
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sticky note preview"
              className="rounded px-1 text-xs leading-none text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
          {notes.map((note) => (
            <div
              key={note.id}
              className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                POPOVER_NOTE_COLORS[note.color] ?? POPOVER_NOTE_COLORS.yellow
              }`}
            >
              {note.content}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
