import type { KnowledgeNode, StickyNote } from '@knowledge-vault/shared';
import type { FlowTreeNode } from './TreeNode';

export function getNodeWidth(depth: number): number {
  if (depth === 0) return 180;
  if (depth === 1) return 205;
  if (depth === 2) return 195;
  return 184;
}

export function getNodeSlotHeight(depth: number): number {
  if (depth === 0) return 86;
  if (depth === 1) return 80;
  if (depth === 2) return 68;
  return 58;
}

function getColumnGap(depth: number): number {
  if (depth === 0) return 108;
  if (depth === 1) return 92;
  return 80;
}

function getColumnX(depth: number): number {
  let x = 0;
  for (let d = 0; d < depth; d++) {
    x += getNodeWidth(d) + getColumnGap(d);
  }
  return x;
}

export function getInitialCollapsedIds(allNodes: KnowledgeNode[]): Set<string> {
  if (allNodes.length <= 20) return new Set();

  const hasChildren = new Set<string>();
  for (const node of allNodes) {
    if (node.parentNodeId) hasChildren.add(node.parentNodeId);
  }

  // Start cleanly showing Subject (L0) -> 5–10 Units (L1) with +N pills so every branch
  // expands smoothly across levels 1 -> 2 -> 3 -> 4 -> 5+.
  const collapsed = new Set<string>();
  for (const node of allNodes) {
    if (node.level >= 1 && hasChildren.has(node.id)) {
      collapsed.add(node.id);
    }
  }
  return collapsed;
}

/**
 * Lays out the visible tree left to right and returns React Flow nodes plus visibility and colors.
 * Each node gets a screen-reader label and a focus ring; nodes with unknown parents become roots.
 */
export function computeMindMapLayout(
  allNodes: KnowledgeNode[],
  collapsedIds: Set<string>,
  completedIds: Set<string>,
  selectedNodeId: string | null,
  notesByNode: Map<string, StickyNote[]>,
  openNotePopoverNodeId: string | null,
  onToggleCollapse: (nodeId: string) => void,
  onToggleNotePopover: (nodeId: string) => void,
  onCloseNotePopover: () => void,
): {
  nodes: FlowTreeNode[];
  visibleIds: Set<string>;
  nodeColorMap: Map<string, number>;
  maxDepth: number;
} {
  const childrenMap = new Map<string | null, KnowledgeNode[]>();
  const knownIds = new Set(allNodes.map((n) => n.id));

  for (const node of allNodes) {
    const parentKey =
      node.parentNodeId && knownIds.has(node.parentNodeId)
        ? node.parentNodeId
        : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(node);
    childrenMap.set(parentKey, list);
  }

  const subtreeHeight = new Map<string, number>();
  const measure = (node: KnowledgeNode, depth: number): number => {
    const selfHeight = getNodeSlotHeight(depth);
    const children = childrenMap.get(node.id) ?? [];
    if (children.length === 0 || collapsedIds.has(node.id)) {
      subtreeHeight.set(node.id, selfHeight);
      return selfHeight;
    }

    const totalChildHeight = children.reduce(
      (sum, child) => sum + measure(child, depth + 1),
      0,
    );
    const height = Math.max(selfHeight, totalChildHeight);
    subtreeHeight.set(node.id, height);
    return height;
  };

  const roots = childrenMap.get(null) ?? [];
  for (const root of roots) {
    measure(root, 0);
  }

  const visibleIds = new Set<string>();
  const nodeColorMap = new Map<string, number>();
  const flowNodes: FlowTreeNode[] = [];
  let maxDepth = 0;

  const place = (node: KnowledgeNode, depth: number, topY: number): void => {
    const colorIndex = depth === 0 ? -1 : depth - 1;
    visibleIds.add(node.id);
    nodeColorMap.set(node.id, colorIndex);
    if (depth > maxDepth) maxDepth = depth;

    const children = childrenMap.get(node.id) ?? [];
    const isCollapsed = collapsedIds.has(node.id);
    const selfHeight = getNodeSlotHeight(depth);
    const branchHeight = subtreeHeight.get(node.id) ?? selfHeight;
    const boxVisualHeight = depth === 0 ? 58 : depth === 1 ? 54 : depth === 2 ? 46 : 40;
    const y = topY + (branchHeight - boxVisualHeight) / 2;

    flowNodes.push({
      id: node.id,
      type: 'treeNode',
      ariaLabel:
        children.length > 0
          ? `${node.label}, ${isCollapsed ? 'collapsed' : 'expanded'}`
          : node.label,
      // React Flow removes the focus outline, so the ring has to be a box-shadow (#67).
      className:
        'rounded-xl focus-visible:ring-4 focus-visible:ring-indigo-500 dark:focus-visible:ring-indigo-300',
      position: { x: getColumnX(depth), y },
      draggable: false,
      zIndex: openNotePopoverNodeId === node.id ? 1000 : 1,
      data: {
        label: node.label,
        depth,
        colorIndex,
        isCompleted: completedIds.has(node.id),
        notes: notesByNode.get(node.id) ?? [],
        isNotePopoverOpen: openNotePopoverNodeId === node.id,
        hasChildren: children.length > 0,
        childCount: children.length,
        isCollapsed,
        isSelected: node.id === selectedNodeId,
        onToggleCollapse,
        onToggleNotePopover,
        onCloseNotePopover,
      },
    });

    if (children.length > 0 && !isCollapsed) {
      let childTop = topY;
      for (const child of children) {
        const childSpan = subtreeHeight.get(child.id) ?? getNodeSlotHeight(depth + 1);
        place(child, depth + 1, childTop);
        childTop += childSpan;
      }
    }
  };

  let cursorY = 0;
  for (const root of roots) {
    const span = subtreeHeight.get(root.id) ?? getNodeSlotHeight(0);
    place(root, 0, cursorY);
    cursorY += span + 48;
  }

  return { nodes: flowNodes, visibleIds, nodeColorMap, maxDepth };
}
