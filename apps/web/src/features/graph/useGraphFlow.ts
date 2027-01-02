import { useCallback, useMemo, useState } from 'react';
import type { Edge } from '@xyflow/react';
import type { KnowledgeGraph, KnowledgeNode, StickyNote } from '@knowledge-vault/shared';
import { computeMindMapLayout, getInitialCollapsedIds } from './graphLayout';
import { resolveCustomNodeHex, useGraphLevelColors } from './graphColorSettings';
import { useGraphEdgeStyle } from './graphEdgeSettings';
import { NODE_COLOR_PALETTE, ROOT_NODE_COLOR } from './TreeNode';

interface UseGraphFlowOptions {
  graph: KnowledgeGraph;
  nodeById: Map<string, KnowledgeNode>;
  childrenByParent: Map<string, KnowledgeNode[]>;
  completedIds: Set<string>;
  selectedNodeId: string | null;
  notesByNode: Map<string, StickyNote[]>;
  openNotePopoverNodeId: string | null;
  onToggleNotePopover: (nodeId: string) => void;
  onCloseNotePopover: () => void;
}

/**
 * Owns the collapsed state and turns the graph into React Flow nodes and edges.
 * Also returns `collapsedIds`, `visibleIds` and `toggleCollapse` for keyboard navigation (#67).
 */
export function useGraphFlow({
  graph,
  nodeById,
  childrenByParent,
  completedIds,
  selectedNodeId,
  notesByNode,
  openNotePopoverNodeId,
  onToggleNotePopover,
  onCloseNotePopover,
}: UseGraphFlowOptions) {
  const defaultCollapsedIds = useMemo(
    () => getInitialCollapsedIds(graph.nodes),
    [graph.nodes],
  );
  const [collapsedState, setCollapsedState] = useState<{
    graph: KnowledgeGraph;
    ids: Set<string>;
  }>(() => ({ graph, ids: defaultCollapsedIds }));

  const collapsedIds =
    collapsedState.graph === graph ? collapsedState.ids : defaultCollapsedIds;

  const expandAncestors = useCallback(
    (ids: Iterable<string>) => {
      setCollapsedState((prev) => {
        const base = prev.graph === graph ? prev.ids : defaultCollapsedIds;
        const next = new Set(base);
        for (const id of ids) {
          let cursor = nodeById.get(id)?.parentNodeId ?? null;
          while (cursor) {
            next.delete(cursor);
            cursor = nodeById.get(cursor)?.parentNodeId ?? null;
          }
        }
        return { graph, ids: next };
      });
    },
    [graph, defaultCollapsedIds, nodeById],
  );

  const toggleCollapse = useCallback(
    (nodeId: string) => {
      setCollapsedState((prev) => {
        const base = prev.graph === graph ? prev.ids : defaultCollapsedIds;
        const next = new Set(base);
        if (next.has(nodeId)) next.delete(nodeId);
        else next.add(nodeId);
        return { graph, ids: next };
      });
    },
    [graph, defaultCollapsedIds],
  );

  const expandAll = useCallback(
    () => setCollapsedState({ graph, ids: new Set() }),
    [graph],
  );

  const collapseAll = useCallback(() => {
    const next = new Set<string>();
    for (const node of graph.nodes) {
      if (node.level >= 1 && childrenByParent.has(node.id)) next.add(node.id);
    }
    setCollapsedState({ graph, ids: next });
  }, [graph, childrenByParent]);

  const { nodes: flowNodes, visibleIds, nodeColorMap } = useMemo(
    () =>
      computeMindMapLayout(
        graph.nodes,
        collapsedIds,
        completedIds,
        selectedNodeId,
        notesByNode,
        openNotePopoverNodeId,
        toggleCollapse,
        onToggleNotePopover,
        onCloseNotePopover,
      ),
    [
      graph.nodes,
      collapsedIds,
      completedIds,
      selectedNodeId,
      notesByNode,
      openNotePopoverNodeId,
      toggleCollapse,
      onToggleNotePopover,
      onCloseNotePopover,
    ],
  );

  const colorOverrides = useGraphLevelColors();
  const edgeStyle = useGraphEdgeStyle();

  const flowEdges: Edge[] = useMemo(
    () =>
      graph.edges
        .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
        .map((e) => {
          const isHighlighted = e.source === selectedNodeId || e.target === selectedNodeId;
          const targetDepth = nodeById.get(e.target)?.level ?? 1;
          const customHex = resolveCustomNodeHex(targetDepth, colorOverrides);
          const colorIdx = nodeColorMap.get(e.target) ?? -1;
          const color =
            customHex ??
            (colorIdx < 0
              ? ROOT_NODE_COLOR.edge
              : NODE_COLOR_PALETTE[colorIdx % NODE_COLOR_PALETTE.length].edge);
          return {
            id: e.id,
            source: e.source,
            target: e.target,
            type: edgeStyle,
            animated: false,
            style: {
              stroke: color,
              strokeWidth: isHighlighted ? 2.4 : 1.75,
              opacity: isHighlighted ? 1 : 0.82,
            },
          };
        }),
    [graph.edges, visibleIds, nodeColorMap, nodeById, selectedNodeId, colorOverrides, edgeStyle],
  );

  return {
    flowNodes,
    flowEdges,
    nodeColorMap,
    collapsedIds,
    visibleIds,
    toggleCollapse,
    expandAncestors,
    expandAll,
    collapseAll,
  };
}
