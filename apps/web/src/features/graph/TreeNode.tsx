import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { TreeNodeNotePopover } from './TreeNodeNotePopover';
import {
  getNodeBoxClasses,
  getNodeColorTheme,
  getNodeTextClasses,
} from './treeNodeTheme';
import type { FlowTreeNode } from './treeNodeTheme';

export { NODE_COLOR_PALETTE, ROOT_NODE_COLOR } from './treeNodeTheme';
export type { FlowTreeNode, NodeColorTheme, TreeNodeData } from './treeNodeTheme';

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

  const theme = getNodeColorTheme(depth, colorIndex);

  return (
    <div className={getNodeBoxClasses(depth, colorIndex, isSelected, isCompleted)}>
      {depth > 0 && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-1.5 !h-1.5 !border-0 !bg-transparent !left-0"
        />
      )}

      <TreeNodeNotePopover
        nodeId={id}
        notes={notes}
        isOpen={isNotePopoverOpen}
        onToggle={onToggleNotePopover}
        onClose={onCloseNotePopover}
      />

      <span className={`${getNodeTextClasses(depth)} inline-flex items-center justify-center gap-1.5`}>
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
