import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Edge } from '@xyflow/react';
import type { KnowledgeGraph, KnowledgeNode, StickyNote } from '@knowledge-vault/shared';
import { computeMindMapLayout, getInitialCollapsedIds } from './graphLayout';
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
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() =>
    getInitialCollapsedIds(graph.nodes),
  );

  useEffect(() => {
    setCollapsedIds(getInitialCollapsedIds(graph.nodes));
  }, [graph]);

  const expandAncestors = useCallback(
    (ids: Iterable<string>) => {
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) {
          let cursor = nodeById.get(id)?.parentNodeId ?? null;
          while (cursor) {
            next.delete(cursor);
            cursor = nodeById.get(cursor)?.parentNodeId ?? null;
          }
        }
        return next;
      });
    },
    [nodeById],
  );

  const toggleCollapse = useCallback((nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => setCollapsedIds(new Set()), []);

  const collapseAll = useCallback(() => {
    const next = new Set<string>();
    for (const node of graph.nodes) {
      if (node.level >= 1 && childrenByParent.has(node.id)) next.add(node.id);
    }
    setCollapsedIds(next);
  }, [graph.nodes, childrenByParent]);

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

  const flowEdges: Edge[] = useMemo(
    () =>
      graph.edges
        .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
        .map((e) => {
          const isHighlighted = e.source === selectedNodeId || e.target === selectedNodeId;
          const colorIdx = nodeColorMap.get(e.target) ?? -1;
          const color =
            colorIdx < 0
              ? ROOT_NODE_COLOR.edge
              : NODE_COLOR_PALETTE[colorIdx % NODE_COLOR_PALETTE.length].edge;
          return {
            id: e.id,
            source: e.source,
            target: e.target,
            type: 'default',
            animated: false,
            style: {
              stroke: color,
              strokeWidth: isHighlighted ? 2.4 : 1.75,
              opacity: isHighlighted ? 1 : 0.82,
            },
          };
        }),
    [graph.edges, visibleIds, nodeColorMap, selectedNodeId],
  );

  return { flowNodes, flowEdges, nodeColorMap, expandAncestors, expandAll, collapseAll };
}
