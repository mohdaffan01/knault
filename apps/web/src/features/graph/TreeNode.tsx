import { Handle, Position } from '@xyflow/react';
import type { Node, NodeProps } from '@xyflow/react';
import type { StickyNote, StickyNoteColor } from '@knowledge-vault/shared';

const POPOVER_NOTE_COLORS: Record<StickyNoteColor, string> = {
  yellow:
    'bg-amber-100/98 dark:bg-[#3a321d] border-amber-400/70 dark:border-amber-400/50 text-amber-950 dark:text-amber-100',
  green:
    'bg-emerald-100/98 dark:bg-[#19342c] border-emerald-400/70 dark:border-emerald-400/50 text-emerald-950 dark:text-emerald-100',
  blue:
    'bg-sky-100/98 dark:bg-[#1a2f45] border-sky-400/70 dark:border-sky-400/50 text-sky-950 dark:text-sky-100',
  pink:
    'bg-pink-100/98 dark:bg-[#3c2032] border-pink-400/70 dark:border-pink-400/50 text-pink-950 dark:text-pink-100',
  purple:
    'bg-purple-100/98 dark:bg-[#2d2142] border-purple-400/70 dark:border-purple-400/50 text-purple-950 dark:text-purple-100',
};

export interface NodeColorTheme {
  box: string;
  completedBox: string;
  selectedRing: string;
  pill: string;
  edge: string;
  minimap: string;
}

export const NODE_COLOR_PALETTE: NodeColorTheme[] = [
  // Green (Emerald)
  {
    box: 'border-emerald-400/40 dark:border-emerald-400/35 bg-emerald-50/90 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100',
    completedBox: 'border-emerald-600 dark:border-emerald-500 bg-emerald-600 dark:bg-emerald-600 text-white',
    selectedRing: 'ring-2 ring-emerald-400/45 border-emerald-500/70 dark:border-emerald-300/70',
    pill: 'border-emerald-400/45 dark:border-emerald-400/40 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900',
    edge: '#10b981',
    minimap: '#10b981',
  },
  // Blue
  {
    box: 'border-blue-400/40 dark:border-blue-400/35 bg-blue-50/90 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100',
    completedBox: 'border-blue-600 dark:border-blue-500 bg-blue-600 dark:bg-blue-600 text-white',
    selectedRing: 'ring-2 ring-blue-400/45 border-blue-500/70 dark:border-blue-300/70',
    pill: 'border-blue-400/45 dark:border-blue-400/40 text-blue-700 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900',
    edge: '#3b82f6',
    minimap: '#3b82f6',
  },
  // Yellow (Amber)
  {
    box: 'border-amber-400/45 dark:border-amber-400/35 bg-amber-50/95 dark:bg-amber-950/55 text-amber-950 dark:text-amber-100',
    completedBox: 'border-amber-500 dark:border-amber-400 bg-amber-500 dark:bg-amber-500 text-slate-950',
    selectedRing: 'ring-2 ring-amber-400/45 border-amber-500/70 dark:border-amber-300/70',
    pill: 'border-amber-400/50 dark:border-amber-400/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900',
    edge: '#f59e0b',
    minimap: '#f59e0b',
  },
  // Red (Rose)
  {
    box: 'border-rose-400/40 dark:border-rose-400/35 bg-rose-50/90 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100',
    completedBox: 'border-rose-600 dark:border-rose-500 bg-rose-600 dark:bg-rose-600 text-white',
    selectedRing: 'ring-2 ring-rose-400/45 border-rose-500/70 dark:border-rose-300/70',
    pill: 'border-rose-400/45 dark:border-rose-400/40 text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900',
    edge: '#f43f5e',
    minimap: '#f43f5e',
  },
  // Purple
  {
    box: 'border-purple-400/40 dark:border-purple-400/35 bg-purple-50/90 dark:bg-purple-950/60 text-purple-950 dark:text-purple-100',
    completedBox: 'border-purple-600 dark:border-purple-500 bg-purple-600 dark:bg-purple-600 text-white',
    selectedRing: 'ring-2 ring-purple-400/45 border-purple-500/70 dark:border-purple-300/70',
    pill: 'border-purple-400/45 dark:border-purple-400/40 text-purple-700 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-purple-900',
    edge: '#a855f7',
    minimap: '#a855f7',
  },
  // Cyan
  {
    box: 'border-cyan-400/40 dark:border-cyan-400/35 bg-cyan-50/90 dark:bg-cyan-950/60 text-cyan-950 dark:text-cyan-100',
    completedBox: 'border-cyan-600 dark:border-cyan-500 bg-cyan-600 dark:bg-cyan-600 text-white',
    selectedRing: 'ring-2 ring-cyan-400/45 border-cyan-500/70 dark:border-cyan-300/70',
    pill: 'border-cyan-400/45 dark:border-cyan-400/40 text-cyan-700 dark:text-cyan-200 hover:bg-cyan-100 dark:hover:bg-cyan-900',
    edge: '#06b6d4',
    minimap: '#06b6d4',
  },
  // Orange
  {
    box: 'border-orange-400/40 dark:border-orange-400/35 bg-orange-50/90 dark:bg-orange-950/60 text-orange-950 dark:text-orange-100',
    completedBox: 'border-orange-500 dark:border-orange-400 bg-orange-500 dark:bg-orange-500 text-white',
    selectedRing: 'ring-2 ring-orange-400/45 border-orange-500/70 dark:border-orange-300/70',
    pill: 'border-orange-400/45 dark:border-orange-400/40 text-orange-800 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-orange-900',
    edge: '#f97316',
    minimap: '#f97316',
  },
  // Pink
  {
    box: 'border-pink-400/40 dark:border-pink-400/35 bg-pink-50/90 dark:bg-pink-950/60 text-pink-950 dark:text-pink-100',
    completedBox: 'border-pink-600 dark:border-pink-500 bg-pink-600 dark:bg-pink-600 text-white',
    selectedRing: 'ring-2 ring-pink-400/45 border-pink-500/70 dark:border-pink-300/70',
    pill: 'border-pink-400/45 dark:border-pink-400/40 text-pink-700 dark:text-pink-200 hover:bg-pink-100 dark:hover:bg-pink-900',
    edge: '#ec4899',
    minimap: '#ec4899',
  },
  // Teal
  {
    box: 'border-teal-400/40 dark:border-teal-400/35 bg-teal-50/90 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100',
    completedBox: 'border-teal-600 dark:border-teal-500 bg-teal-600 dark:bg-teal-600 text-white',
    selectedRing: 'ring-2 ring-teal-400/45 border-teal-500/70 dark:border-teal-300/70',
    pill: 'border-teal-400/45 dark:border-teal-400/40 text-teal-700 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900',
    edge: '#14b8a6',
    minimap: '#14b8a6',
  },
  // Lime
  {
    box: 'border-lime-500/35 dark:border-lime-400/35 bg-lime-50/90 dark:bg-lime-950/55 text-lime-950 dark:text-lime-100',
    completedBox: 'border-lime-600 dark:border-lime-500 bg-lime-600 dark:bg-lime-600 text-white',
    selectedRing: 'ring-2 ring-lime-400/45 border-lime-600/60 dark:border-lime-300/70',
    pill: 'border-lime-500/40 dark:border-lime-400/40 text-lime-800 dark:text-lime-200 hover:bg-lime-100 dark:hover:bg-lime-900',
    edge: '#84cc16',
    minimap: '#84cc16',
  },
];

export const ROOT_NODE_COLOR: NodeColorTheme = {
  box: 'border-[#3b5980]/55 dark:border-[#4b72a3]/45 bg-[#263b56] dark:bg-[#263b56] text-white',
  completedBox: 'border-sky-400/70 dark:border-sky-400/70 bg-[#1d4ed8] dark:bg-[#1e4a8c] text-white',
  selectedRing: 'ring-2 ring-sky-400/45 border-sky-300/60 dark:border-sky-300/55',
  pill: 'border-[#4b72a3]/55 dark:border-[#4b72a3]/50 text-sky-900 dark:text-sky-100 hover:bg-sky-50 dark:hover:bg-slate-800',
  edge: '#3b5980',
  minimap: '#263b56',
};

export interface TreeNodeData extends Record<string, unknown> {
  label: string;
  depth: number;
  colorIndex: number;
  isCompleted: boolean;
  notes: StickyNote[];
  isNotePopoverOpen: boolean;
  hasChildren: boolean;
  childCount: number;
  isCollapsed: boolean;
  isSelected: boolean;
  onToggleCollapse: (nodeId: string) => void;
  onToggleNotePopover: (nodeId: string) => void;
  onCloseNotePopover: () => void;
}

export type FlowTreeNode = Node<TreeNodeData, 'treeNode'>;

function getColorTheme(depth: number, colorIndex: number): NodeColorTheme {
  if (depth === 0) return ROOT_NODE_COLOR;
  return NODE_COLOR_PALETTE[Math.abs(colorIndex) % NODE_COLOR_PALETTE.length];
}

function getBoxClasses(
  depth: number,
  colorIndex: number,
  isSelected: boolean,
  isCompleted: boolean,
): string {
  const theme = getColorTheme(depth, colorIndex);
  const fillClasses = isCompleted ? theme.completedBox : theme.box;
  const base =
    'relative flex items-center justify-center rounded-xl border transition-all select-none shadow-sm';
  const selectionRing = isSelected
    ? theme.selectedRing
    : 'hover:brightness-95 dark:hover:brightness-110';

  if (depth === 0) {
    return `${base} ${fillClasses} ${selectionRing} w-[180px] min-h-[58px] px-4 py-3`;
  }
  if (depth === 1) {
    return `${base} ${fillClasses} ${selectionRing} w-[205px] min-h-[54px] px-4 py-2.5`;
  }
  if (depth === 2) {
    return `${base} ${fillClasses} ${selectionRing} w-[195px] min-h-[46px] px-3.5 py-2`;
  }
  return `${base} ${fillClasses} ${selectionRing} w-[184px] min-h-[40px] px-3 py-1.5`;
}

function getTextClasses(depth: number): string {
  if (depth === 0) return 'text-lg font-medium tracking-tight text-center leading-tight line-clamp-2';
  if (depth === 1) return 'text-sm font-medium text-center leading-snug line-clamp-2';
  if (depth === 2) return 'text-xs font-medium text-center leading-snug line-clamp-2';
  return 'text-[11px] font-medium text-center leading-snug line-clamp-2';
}

export function TreeNode({ id, data }: NodeProps<FlowTreeNode>) {
  const {
    label,
    depth,
    colorIndex,
    isCompleted,
    notes,
    isNotePopoverOpen,
    hasChildren,
    childCount,
    isCollapsed,
    isSelected,
    onToggleCollapse,
    onToggleNotePopover,
    onCloseNotePopover,
  } = data;

  const theme = getColorTheme(depth, colorIndex);
  const noteCount = notes.length;

  return (
    <div className={getBoxClasses(depth, colorIndex, isSelected, isCompleted)}>
      {/* Incoming arrow attaches at exact left-middle edge */}
      {depth > 0 && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-1.5 !h-1.5 !border-0 !bg-transparent !left-0"
        />
      )}

      {/* Sticky note indicator badge (shows when node has >= 1 sticky note) */}
      {noteCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleNotePopover(id);
          }}
          title={`${noteCount} sticky note${noteCount === 1 ? '' : 's'} — click to view`}
          className="nodrag nopan absolute -top-2.5 -right-2 z-20 inline-flex items-center gap-0.5 rounded-full border border-amber-400/70 bg-amber-100 dark:bg-amber-400/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-950 shadow-sm hover:scale-105 transition-transform cursor-pointer"
        >
          <svg
            className="h-2.5 w-2.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h7l5-5V5a2 2 0 00-2-2H4zm7 9V5h3v6h-2a1 1 0 00-1 1z" />
          </svg>
          {noteCount}
        </button>
      )}

      {/* In-graph floating sticky note card shown right beside the node */}
      {isNotePopoverOpen && noteCount > 0 && (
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
              onClick={onCloseNotePopover}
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

      <span className={`${getTextClasses(depth)} inline-flex items-center justify-center gap-1.5`}>
        {isCompleted && (
          <svg
            className="h-3.5 w-3.5 shrink-0 opacity-95"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.8}
            aria-label="Completed"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
        <span className="line-clamp-2">{label}</span>
      </span>

      {/* Expand/Collapse button for branches at any depth */}
      {hasChildren && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse(id);
          }}
          title={isCollapsed ? `Expand ${childCount} sub-topic(s)` : 'Collapse branch'}
          className={`nodrag nopan absolute -right-3 top-1/2 -translate-y-1/2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full border bg-white dark:bg-slate-900 px-1 text-[10px] font-semibold transition-colors cursor-pointer ${theme.pill}`}
        >
          {isCollapsed ? `+${childCount}` : '−'}
        </button>
      )}

      {/* Outgoing arrows shoot from exact right-middle edge */}
      {hasChildren && (
        <Handle
          type="source"
          position={Position.Right}
          className="!w-1.5 !h-1.5 !border-0 !bg-transparent !right-0"
        />
      )}
    </div>
  );
}
