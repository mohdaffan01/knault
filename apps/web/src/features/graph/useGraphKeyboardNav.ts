import { useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import type { KnowledgeNode } from '@knowledge-vault/shared';
import { isEditableTarget } from '../../lib/shortcuts';

export interface GraphTree {
  parentOf: Map<string, string | null>;
  /** Child ids in drawing order; the `null` key holds the roots. */
  childrenOf: Map<string | null, string[]>;
}

export type ArrowAction = { type: 'select' | 'expand'; id: string } | null;

/**
 * Indexes nodes by parent and children for keyboard moves (#67).
 * A node whose parent id is unknown becomes a root, matching `computeMindMapLayout`.
 */
export function buildGraphTree(nodes: KnowledgeNode[]): GraphTree {
  const knownIds = new Set(nodes.map((n) => n.id));
  const parentOf = new Map<string, string | null>();
  const childrenOf = new Map<string | null, string[]>();
  for (const { id, parentNodeId } of nodes) {
    const parentId = parentNodeId && knownIds.has(parentNodeId) ? parentNodeId : null;
    parentOf.set(id, parentId);
    childrenOf.set(parentId, [...(childrenOf.get(parentId) ?? []), id]);
  }
  return { parentOf, childrenOf };
}

/**
 * Returns the node itself when it is drawn, otherwise its nearest drawn ancestor.
 * Returns null for unknown ids and for parent cycles that never reach a drawn node.
 */
export function findVisibleNodeId(
  nodeId: string | null,
  tree: GraphTree,
  visibleIds: Set<string>,
): string | null {
  const seen = new Set<string>();
  let cursor = nodeId;
  while (cursor && !seen.has(cursor)) {
    if (visibleIds.has(cursor)) return cursor;
    seen.add(cursor);
    cursor = tree.parentOf.get(cursor) ?? null;
  }
  return null;
}

/**
 * Maps an arrow key to a move in the left-to-right tree, or null when there is nowhere to go.
 * `currentId` must be a drawn node; null (nothing selected or focused) selects the first root.
 */
export function getArrowAction(
  key: string,
  currentId: string | null,
  tree: GraphTree,
  collapsedIds: Set<string>,
): ArrowAction {
  const select = (id: string | null | undefined): ArrowAction =>
    id ? { type: 'select', id } : null;

  if (!currentId) return select(tree.childrenOf.get(null)?.[0]);
  const parentId = tree.parentOf.get(currentId) ?? null;
  if (key === 'ArrowLeft') return select(parentId);
  if (key === 'ArrowRight') {
    const firstChild = tree.childrenOf.get(currentId)?.[0];
    return firstChild && collapsedIds.has(currentId)
      ? { type: 'expand', id: currentId }
      : select(firstChild);
  }
  const siblings = tree.childrenOf.get(parentId) ?? [];
  return select(siblings[siblings.indexOf(currentId) + (key === 'ArrowUp' ? -1 : 1)]);
}

interface UseGraphKeyboardNavOptions {
  nodes: KnowledgeNode[];
  collapsedIds: Set<string>;
  visibleIds: Set<string>;
  selectedNodeId: string | null;
  isPopoverOpen: boolean;
  onSelect: (nodeId: string | null) => void;
  onToggleCollapse: (nodeId: string) => void;
  onOpenDetails: (nodeId: string) => void;
  onClosePopovers: () => void;
}

/**
 * Returns the `onKeyDown` handler for `<ReactFlow>`: arrows, +/-, Enter/Space and Escape (#67).
 * Starts from the focused node, else the selected one. Ignores typing, Ctrl/Meta/Alt combos
 * and open modals, and calls preventDefault only when a key really did something.
 */
export function useGraphKeyboardNav({
  nodes,
  collapsedIds,
  visibleIds,
  selectedNodeId,
  isPopoverOpen,
  onSelect,
  onToggleCollapse,
  onOpenDetails,
  onClosePopovers,
}: UseGraphKeyboardNavOptions) {
  const tree = useMemo(() => buildGraphTree(nodes), [nodes]);

  return (event: KeyboardEvent<HTMLElement>): void => {
    const { key } = event;
    const target = event.target as Element;
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.nativeEvent.isComposing ||
      isEditableTarget(target) ||
      document.querySelector('[aria-modal="true"]')
    ) {
      return;
    }

    const focusedNode = target.closest<HTMLElement>('.react-flow__node');
    const currentId = findVisibleNodeId(
      focusedNode?.dataset.id ?? selectedNodeId,
      tree,
      visibleIds,
    );

    switch (key) {
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown': {
        const action = getArrowAction(key, currentId, tree, collapsedIds);
        if (!action) return;
        if (action.type === 'expand') {
          onToggleCollapse(action.id);
        } else {
          onSelect(action.id);
          // Every arrow target is already drawn, so it can take focus right away.
          Array.from(event.currentTarget.querySelectorAll<HTMLElement>('.react-flow__node'))
            .find((el) => el.dataset.id === action.id)
            ?.focus({ preventScroll: true });
        }
        break;
      }
      case '+':
      case '=':
      case '-':
      case '_': {
        if (!currentId || !tree.childrenOf.has(currentId)) return;
        const wantsExpand = key === '+' || key === '=';
        if (collapsedIds.has(currentId) !== wantsExpand) return;
        onToggleCollapse(currentId);
        break;
      }
      case 'Enter':
      case ' ':
        if (!currentId || target.closest('button, a')) return;
        onOpenDetails(currentId);
        break;
      case 'Escape':
        if (isPopoverOpen) {
          onClosePopovers();
          // Focus may sit on the popover's own close button, which is about to disappear.
          focusedNode?.focus({ preventScroll: true });
        } else if (selectedNodeId) {
          onSelect(null);
        } else {
          return;
        }
        break;
      default:
        return;
    }
    event.preventDefault();
  };
}
