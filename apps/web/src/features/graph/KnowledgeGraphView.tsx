import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
} from '@xyflow/react';
import type { Edge } from '@xyflow/react';
import type {
  GeneratedNote,
  KnowledgeGraph,
  KnowledgeNode,
  NodeContentResponse,
  NoteStyle,
  StickyNote,
  StickyNoteColor,
} from '@knowledge-vault/shared';
import {
  createStickyNote,
  deleteStickyNote,
  fetchDocumentPage,
  fetchFolderNotes,
  fetchNodeContent,
  searchRagChunks,
  updateStickyNote,
} from '../../lib/api';
import type { DocumentPageResponse, RagSearchMatch } from '../../lib/api';
import { MakeNotesModal } from '../notes/MakeNotesModal';
import { isEditableTarget } from '../../lib/shortcuts';
import { exportGraphAsHtml, exportGraphAsPng } from './exportGraph';
import { FormattedPdfContent } from './FormattedPdfContent';
import { StickyNotesPanel } from './StickyNotesPanel';
import { NODE_COLOR_PALETTE, ROOT_NODE_COLOR, TreeNode } from './TreeNode';
import type { FlowTreeNode } from './TreeNode';

interface KnowledgeGraphViewProps {
  graph: KnowledgeGraph;
  sidebarCollapsed: boolean;
  defaultDocumentId?: string | null;
  onMakeNotes: (
    folderId: string,
    nodeId: string,
    options: { style: NoteStyle; customPrompt?: string },
  ) => Promise<GeneratedNote>;
  onOpenCreatedNotes: (noteId?: string | null) => void;
  onBack: () => void;
}

const RIGHT_PANEL_MIN_WIDTH = 260;
const RIGHT_PANEL_COLLAPSE_THRESHOLD = 140;

type ExplorerTab = 'full' | 'summary' | 'pages' | 'sticky';

const NODE_TYPES = {
  treeNode: TreeNode,
};

function getNodeWidth(depth: number): number {
  if (depth === 0) return 180;
  if (depth === 1) return 205;
  if (depth === 2) return 195;
  return 184;
}

function getNodeSlotHeight(depth: number): number {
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

function computeMindMapLayout(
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

function getInitialCollapsedIds(allNodes: KnowledgeNode[]): Set<string> {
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

export function KnowledgeGraphView({
  graph,
  sidebarCollapsed,
  defaultDocumentId = null,
  onMakeNotes,
  onOpenCreatedNotes,
  onBack,
}: KnowledgeGraphViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    graph.nodes[0]?.id ?? null,
  );
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() =>
    getInitialCollapsedIds(graph.nodes),
  );
  const [activeTab, setActiveTab] = useState<ExplorerTab>('full');
  const [showRawText, setShowRawText] = useState(false);

  // Resizable & hideable right Explorer panel
  const [panelWidth, setPanelWidth] = useState(410);
  const [panelHidden, setPanelHidden] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isResizingPanel = useRef(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setPanelHidden((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStartPanelResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingPanel.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (e: PointerEvent) => {
      if (!isResizingPanel.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const nextWidth = rect.right - e.clientX;
      if (nextWidth < RIGHT_PANEL_COLLAPSE_THRESHOLD) {
        setPanelHidden(true);
        return;
      }
      const maxWidth = Math.max(RIGHT_PANEL_MIN_WIDTH + 60, rect.width * 0.68);
      setPanelHidden(false);
      setPanelWidth(Math.min(maxWidth, Math.max(RIGHT_PANEL_MIN_WIDTH, nextWidth)));
    };

    const onUp = () => {
      isResizingPanel.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Completed / Read node tracking (persisted per folder in localStorage)
  const completedStorageKey = `knowledge-vault-read-nodes-v1:${graph.folderId}`;
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(completedStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(completedStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setCompletedIds(Array.isArray(parsed) ? new Set(parsed) : new Set());
    } catch {
      setCompletedIds(new Set());
    }
  }, [completedStorageKey]);

  // Sticky notes state for every node in this folder
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([]);
  const [openNotePopoverNodeId, setOpenNotePopoverNodeId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFolderNotes(graph.folderId)
      .then((notes) => {
        if (!cancelled) setStickyNotes(notes);
      })
      .catch(() => {
        if (!cancelled) setStickyNotes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [graph.folderId]);

  const notesByNode = useMemo(() => {
    const map = new Map<string, StickyNote[]>();
    for (const note of stickyNotes) {
      const list = map.get(note.nodeId) ?? [];
      list.push(note);
      map.set(note.nodeId, list);
    }
    return map;
  }, [stickyNotes]);

  const selectedNodeNotes = useMemo(
    () =>
      selectedNodeId
        ? stickyNotes.filter((n) => n.nodeId === selectedNodeId)
        : [],
    [stickyNotes, selectedNodeId],
  );

  const handleToggleNotePopover = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setPanelHidden(false);
    setActiveTab('sticky');
    setOpenNotePopoverNodeId((prev) => (prev === nodeId ? null : nodeId));
  }, []);

  const handleCloseNotePopover = useCallback(() => {
    setOpenNotePopoverNodeId(null);
  }, []);

  const handleCreateNote = async (content: string, color: StickyNoteColor) => {
    if (!selectedNodeId) return;
    const note = await createStickyNote(
      graph.folderId,
      selectedNodeId,
      content,
      color,
    );
    setStickyNotes((prev) => [note, ...prev]);
  };

  const handleUpdateNote = async (
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ) => {
    const updated = await updateStickyNote(graph.folderId, noteId, patch);
    setStickyNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteStickyNote(graph.folderId, noteId);
    setStickyNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  // Make Notes (.md) generation state
  const [isMakeNotesModalOpen, setIsMakeNotesModalOpen] = useState(false);
  const [isMakingNotes, setIsMakingNotes] = useState(false);
  const [createdNoteFeedback, setCreatedNoteFeedback] = useState<{
    noteId: string;
    filename: string;
  } | null>(null);
  const [makeNotesError, setMakeNotesError] = useState<string | null>(null);

  const handleConfirmMakeNotes = async (options: {
    style: NoteStyle;
    customPrompt: string;
  }) => {
    if (!selectedNodeId || isMakingNotes) return;
    setIsMakingNotes(true);
    setMakeNotesError(null);
    setCreatedNoteFeedback(null);
    try {
      const note = await onMakeNotes(graph.folderId, selectedNodeId, options);
      setCreatedNoteFeedback({ noteId: note.id, filename: note.filename });
      setIsMakeNotesModalOpen(false);
    } catch (err) {
      setMakeNotesError(
        err instanceof Error ? err.message : 'Failed to create notes.',
      );
      setIsMakeNotesModalOpen(false);
    } finally {
      setIsMakingNotes(false);
    }
  };

  // Full lossless PDF content state + cache
  const contentCacheRef = useRef(new Map<string, NodeContentResponse>());
  const [nodeContent, setNodeContent] = useState<NodeContentResponse | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);

  // Direct raw PDF page browser state
  const [browsePageNum, setBrowsePageNum] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [rawPage, setRawPage] = useState<DocumentPageResponse | null>(null);
  const [rawPageLoading, setRawPageLoading] = useState(false);
  const [rawPageError, setRawPageError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<RagSearchMatch[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Reset cache/collapse if graph identity changes (e.g. after rebuild)
  useEffect(() => {
    contentCacheRef.current.clear();
    setCollapsedIds(getInitialCollapsedIds(graph.nodes));
    setSelectedNodeId((prev) =>
      prev && graph.nodes.some((n) => n.id === prev)
        ? prev
        : (graph.nodes[0]?.id ?? null),
    );
  }, [graph]);

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes],
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<string, KnowledgeNode[]>();
    for (const n of graph.nodes) {
      if (!n.parentNodeId) continue;
      const list = map.get(n.parentNodeId) ?? [];
      list.push(n);
      map.set(n.parentNodeId, list);
    }
    return map;
  }, [graph.nodes]);

  const handleToggleCompleted = useCallback(
    (nodeId: string) => {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        const shouldMark = !prev.has(nodeId);

        // 1. Propagate DOWN: mark/unmark this node + ALL descendants recursively
        const stack = [nodeId];
        while (stack.length > 0) {
          const current = stack.pop()!;
          if (shouldMark) {
            next.add(current);
          } else {
            next.delete(current);
          }
          const kids = childrenByParent.get(current) ?? [];
          for (const kid of kids) {
            stack.push(kid.id);
          }
        }

        // 2. Propagate UP: auto-mark ancestor if ALL its children are marked,
        //    or auto-unmark ancestor if any child is unmarked
        let parentId = nodeById.get(nodeId)?.parentNodeId ?? null;
        while (parentId) {
          const siblings = childrenByParent.get(parentId) ?? [];
          if (siblings.length > 0) {
            const allSiblingsRead = siblings.every((s) => next.has(s.id));
            if (allSiblingsRead) {
              next.add(parentId);
            } else {
              next.delete(parentId);
            }
          }
          parentId = nodeById.get(parentId)?.parentNodeId ?? null;
        }

        try {
          localStorage.setItem(
            completedStorageKey,
            JSON.stringify(Array.from(next)),
          );
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    },
    [completedStorageKey, childrenByParent, nodeById],
  );

  const handleToggleCollapse = useCallback((nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const allParentIds = useMemo(
    () => new Set(Array.from(childrenByParent.keys())),
    [childrenByParent],
  );

  const handleExpandAll = () => setCollapsedIds(new Set());
  const handleCollapseAll = () => {
    const next = new Set<string>();
    for (const node of graph.nodes) {
      if (node.level >= 1 && allParentIds.has(node.id)) {
        next.add(node.id);
      }
    }
    setCollapsedIds(next);
  };

  const handleSelectAndExpand = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId);
      // Make sure all ancestors are expanded so the node is visible on canvas
      setCollapsedIds((prev) => {
        const next = new Set(prev);
        let cursor = nodeById.get(nodeId)?.parentNodeId ?? null;
        while (cursor) {
          next.delete(cursor);
          cursor = nodeById.get(cursor)?.parentNodeId ?? null;
        }
        return next;
      });
    },
    [nodeById],
  );

  const { nodes: flowNodes, visibleIds, nodeColorMap } = useMemo(
    () =>
      computeMindMapLayout(
        graph.nodes,
        collapsedIds,
        completedIds,
        selectedNodeId,
        notesByNode,
        openNotePopoverNodeId,
        handleToggleCollapse,
        handleToggleNotePopover,
        handleCloseNotePopover,
      ),
    [
      graph.nodes,
      collapsedIds,
      completedIds,
      selectedNodeId,
      notesByNode,
      openNotePopoverNodeId,
      handleToggleCollapse,
      handleToggleNotePopover,
      handleCloseNotePopover,
    ],
  );

  const flowEdges: Edge[] = useMemo(
    () =>
      graph.edges
        .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
        .map((e) => {
          const isHighlighted =
            e.source === selectedNodeId || e.target === selectedNodeId;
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

  const selectedNode = selectedNodeId ? (nodeById.get(selectedNodeId) ?? null) : null;
  const selectedDocId = selectedNode?.documentId || defaultDocumentId || null;

  const selectedChildren = selectedNode
    ? (childrenByParent.get(selectedNode.id) ?? [])
    : [];

  // Load 100%-lossless verbatim PDF content when node changes
  useEffect(() => {
    if (!selectedNode) {
      setNodeContent(null);
      return;
    }

    // Sync page browser starting page & clear previous note feedback
    setCreatedNoteFeedback(null);
    setMakeNotesError(null);
    const startPage =
      selectedNode.pageRange?.start ??
      selectedNode.references[0]?.pageNumber ??
      1;
    setBrowsePageNum(startPage);
    setPageInput(String(startPage));

    const cached = contentCacheRef.current.get(selectedNode.id);
    if (cached) {
      setNodeContent(cached);
      setContentError(null);
      setContentLoading(false);
      return;
    }

    let cancelled = false;
    setContentLoading(true);
    setContentError(null);

    fetchNodeContent(graph.folderId, selectedNode.id)
      .then((res) => {
        if (cancelled) return;
        contentCacheRef.current.set(selectedNode.id, res);
        setNodeContent(res);
      })
      .catch((err) => {
        if (cancelled) return;
        setContentError(
          err instanceof Error ? err.message : 'Failed to load full PDF content.',
        );
      })
      .finally(() => {
        if (!cancelled) setContentLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [graph.folderId, selectedNode]);

  // Load exact page when Browse Pages tab is active
  useEffect(() => {
    if (activeTab !== 'pages' || !selectedDocId) return;

    let cancelled = false;
    setRawPageLoading(true);
    setRawPageError(null);

    fetchDocumentPage(selectedDocId, browsePageNum)
      .then((res) => {
        if (!cancelled) setRawPage(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setRawPageError(err instanceof Error ? err.message : 'Failed to load page.');
        }
      })
      .finally(() => {
        if (!cancelled) setRawPageLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, selectedDocId, browsePageNum]);

  const openPageInBrowser = (pageNumber: number) => {
    setBrowsePageNum(pageNumber);
    setPageInput(String(pageNumber));
    setActiveTab('pages');
  };

  const handlePageJump = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(pageInput);
    const maxPages = rawPage?.totalPages ?? graph.totalPages ?? 9999;
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= maxPages) {
      setBrowsePageNum(Math.floor(parsed));
    }
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setSearchError(null);
      return;
    }
    setIsSearching(true);
    setSearchError(null);
    try {
      const matches = await searchRagChunks(q, graph.folderId);
      setSearchResults(matches);

      // Find EVERY node matching the query by title/summary/keywords OR matched RAG chunk pages
      const lowerQ = q.toLowerCase();
      const matchedPages = new Set(matches.map((m) => m.metadata.pageNumber));
      const matchedNodeIds = new Set<string>();

      for (const node of graph.nodes) {
        if (node.level === 0) continue;
        const labelHit = node.label.toLowerCase().includes(lowerQ);
        const summaryHit = node.summary.toLowerCase().includes(lowerQ);
        const keywordHit = node.keywords.some((k) => k.toLowerCase().includes(lowerQ));
        if (labelHit || summaryHit || keywordHit) {
          matchedNodeIds.add(node.id);
        }
      }

      // If a RAG chunk matched on a specific page, also reveal the tightest node(s) covering that page
      if (matchedPages.size > 0) {
        for (const pageNum of matchedPages) {
          const covering = graph.nodes.filter((node) => {
            if (node.level === 0) return false;
            const inRange =
              node.pageRange &&
              pageNum >= node.pageRange.start &&
              pageNum <= node.pageRange.end;
            const inRefs = node.references.some((r) => r.pageNumber === pageNum);
            return inRange || inRefs;
          });
          if (covering.length > 0) {
            const maxLevel = Math.max(...covering.map((n) => n.level));
            for (const n of covering) {
              if (n.level === maxLevel) matchedNodeIds.add(n.id);
            }
          }
        }
      }

      // Auto-expand ALL ancestor paths so every matching node is immediately visible on the graph
      if (matchedNodeIds.size > 0) {
        setCollapsedIds((prev) => {
          const next = new Set(prev);
          for (const id of matchedNodeIds) {
            let cursor = nodeById.get(id)?.parentNodeId ?? null;
            while (cursor) {
              next.delete(cursor);
              cursor = nodeById.get(cursor)?.parentNodeId ?? null;
            }
          }
          return next;
        });

        const firstMatch = Array.from(matchedNodeIds)[0];
        if (firstMatch) {
          setSelectedNodeId(firstMatch);
        }
        setPanelHidden(false);
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setIsSearching(false);
    }
  };

  const floatingBtn =
    'shrink-0 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm backdrop-blur-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full min-w-0 overflow-hidden"
    >
      {/* Full-Screen Edge-to-Edge Graph Canvas (NO top navbar strip!) */}
      <div className="relative flex-1 min-w-0 h-full overflow-hidden">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={NODE_TYPES}
          proOptions={{ hideAttribution: true }}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          minZoom={0.12}
          maxZoom={2}
          onPaneClick={() => {
            setOpenNotePopoverNodeId(null);
            setIsExportOpen(false);
          }}
          onNodeClick={(_event, node) => {
            setSelectedNodeId(node.id);
            setPanelHidden(false);
          }}
        >
          <Background gap={22} size={1} />
          <Controls />
          <MiniMap
            zoomable
            pannable
            nodeColor={(node) => {
              const colorIdx = nodeColorMap.get(node.id) ?? -1;
              return colorIdx < 0
                ? ROOT_NODE_COLOR.minimap
                : NODE_COLOR_PALETTE[colorIdx % NODE_COLOR_PALETTE.length].minimap;
            }}
          />
        </ReactFlow>

        {/* Floating Top-Left Button: Back (shifts right when KV logo floats) */}
        <button
          type="button"
          onClick={onBack}
          className={`absolute top-3 z-20 inline-flex items-center gap-1.5 ${floatingBtn} ${
            sidebarCollapsed ? 'left-14' : 'left-3'
          }`}
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        {/* Floating Top-Right Buttons ONLY (no background bar behind them) */}
        <div className="pointer-events-none absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-1.5 max-w-[calc(100%-8rem)]">
          <button
            type="button"
            onClick={handleExpandAll}
            className={`pointer-events-auto ${floatingBtn}`}
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={handleCollapseAll}
            className={`pointer-events-auto ${floatingBtn}`}
          >
            Collapse
          </button>
          <form
            onSubmit={handleSearch}
            className="pointer-events-auto flex items-center gap-1.5"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PDF chunks..."
              className="w-36 xl:w-48 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 shadow-sm backdrop-blur-sm focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSearching ? '…' : 'Search'}
            </button>
          </form>

          {panelHidden && (
            <button
              type="button"
              onClick={() => setPanelHidden(false)}
              title="Show notes panel"
              className={`pointer-events-auto inline-flex items-center gap-1 ${floatingBtn}`}
            >
              Notes
            </button>
          )}
        </div>

        {/* Floating Download Graph Button (directly below Search) */}
        <div className="absolute top-12 right-3 z-20 flex flex-col items-end">
          <button
            type="button"
            onClick={() => setIsExportOpen((prev) => !prev)}
            title="Download graph (HTML / PNG)"
            aria-label="Download graph"
            aria-expanded={isExportOpen}
            className={`inline-flex items-center gap-1 ${floatingBtn}`}
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V4"
              />
            </svg>
          </button>

          {isExportOpen && (
            <div className="mt-1.5 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-1.5 shadow-xl backdrop-blur-sm">
              <button
                type="button"
                onClick={() => {
                  exportGraphAsHtml(graph);
                  setIsExportOpen(false);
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
                  setIsExportOpen(false);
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
      </div>

      {/* Resizable & Hideable Right Explorer Panel */}
      {!panelHidden && (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize or hide notes panel"
            title="Drag to resize panel (drag far right to hide)"
            onPointerDown={handleStartPanelResize}
            className="relative z-30 w-1.5 -ml-[3px] -mr-[3px] shrink-0 cursor-col-resize group hover:bg-indigo-500/40 active:bg-indigo-500/60 transition-colors"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-1 rounded-full bg-slate-300 dark:bg-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>

          <aside
            style={{ width: panelWidth }}
            className="shrink-0 min-w-0 h-full flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 overflow-hidden"
          >
            {selectedNode ? (
              <>
                {/* Clean Header: Node Title + Mark Read toggle + Hide toggle + Tabs */}
                <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-snug min-w-0">
                      {selectedNode.label}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setPanelHidden(true)}
                      title="Hide notes panel"
                      aria-label="Hide notes panel"
                      className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13 5l7 7-7 7M6 5l7 7-7 7"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsMakeNotesModalOpen(true)}
                      disabled={isMakingNotes}
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <svg
                        className="h-3 w-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      {isMakingNotes ? 'Creating…' : 'Make Notes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCompleted(selectedNode.id)}
                      title={
                        completedIds.has(selectedNode.id)
                          ? 'Unmark as read'
                          : 'Mark node as read'
                      }
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        completedIds.has(selectedNode.id)
                          ? 'border-emerald-500/60 bg-emerald-600 text-white hover:bg-emerald-500'
                          : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300'
                      }`}
                    >
                      <svg
                        className="h-3 w-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      {completedIds.has(selectedNode.id) ? 'Read' : 'Mark Read'}
                    </button>
                  </div>

                  {makeNotesError && (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
                      {makeNotesError}
                    </div>
                  )}

                  {createdNoteFeedback && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-800 dark:text-emerald-200">
                      <span className="truncate">
                        Saved & downloaded {createdNoteFeedback.filename}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCreatedNotes(createdNoteFeedback.noteId)}
                        className="shrink-0 font-semibold underline cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  )}

                  {/* Tabs */}
                  <div className="flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-0.5 text-[11px]">
                    {(
                      [
                        ['full', 'Notes'],
                        ['sticky', selectedNodeNotes.length > 0 ? `Sticky (${selectedNodeNotes.length})` : 'Sticky'],
                        ['summary', 'Summary'],
                        ['pages', 'Pages'],
                      ] as Array<[ExplorerTab, string]>
                    ).map(([tab, label]) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 rounded-md py-1.5 font-medium transition-colors cursor-pointer ${
                          activeTab === tab
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
                {searchError && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                    {searchError}
                  </div>
                )}

                {searchResults && (
                  <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Search Matches ({searchResults.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSearchResults(null)}
                        className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                    {searchResults.length === 0 ? (
                      <p className="text-xs text-slate-500">No matching chunks found.</p>
                    ) : (
                      searchResults.map((match) => (
                        <button
                          key={match.id}
                          type="button"
                          onClick={() => openPageInBrowser(match.metadata.pageNumber)}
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
                )}

                {/* Child sub-topics quick jump */}
                {selectedChildren.length > 0 && activeTab !== 'pages' && (
                  <div>
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Sub-topics inside ({selectedChildren.length})
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedChildren.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => handleSelectAndExpand(child.id)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                        >
                          {child.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 1: FULL VERBATIM PDF NOTES (100% lossless) */}
                {activeTab === 'full' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Complete PDF Content
                        {nodeContent && nodeContent.totalMatchedPages > 0
                          ? ` (${nodeContent.totalMatchedPages} page${nodeContent.totalMatchedPages === 1 ? '' : 's'})`
                          : ''}
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowRawText((prev) => !prev)}
                          className="rounded border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
                        >
                          {showRawText ? 'Formatted' : 'Raw'}
                        </button>
                        {nodeContent?.pageRange && (
                          <button
                            type="button"
                            onClick={() =>
                              openPageInBrowser(nodeContent.pageRange!.start)
                            }
                            className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            Page Viewer →
                          </button>
                        )}
                      </div>
                    </div>

                    {contentLoading && (
                      <p className="text-xs text-slate-500">
                        Loading full verbatim content from PDF…
                      </p>
                    )}

                    {contentError && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                        {contentError}
                      </div>
                    )}

                    {!contentLoading && !contentError && nodeContent && (
                      nodeContent.sectionContent ? (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-4">
                          {showRawText ? (
                            <pre className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words font-sans">
                              {nodeContent.sectionContent}
                            </pre>
                          ) : (
                            <FormattedPdfContent text={nodeContent.sectionContent} />
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          No extracted text linked for this node yet.
                        </p>
                      )
                    )}
                  </div>
                )}

                {/* TAB 2: SUMMARY & KEYWORDS */}
                {activeTab === 'summary' && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Document-Only Summary
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {selectedNode.summary}
                      </p>
                    </div>

                    {selectedNode.keywords.length > 0 && (
                      <div>
                        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                          Keywords
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNode.keywords.map((kw) => (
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

                    {selectedNode.references.length > 0 && (
                      <div>
                        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                          PDF Page References
                        </h3>
                        <div className="space-y-2">
                          {selectedNode.references.map((ref, idx) => (
                            <button
                              key={`${ref.pageNumber}-${idx}`}
                              type="button"
                              onClick={() => openPageInBrowser(ref.pageNumber)}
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
                )}

                {/* TAB 4: PER-NODE STICKY NOTES */}
                {activeTab === 'sticky' && (
                  <StickyNotesPanel
                    notes={selectedNodeNotes}
                    onCreate={handleCreateNote}
                    onUpdate={handleUpdateNote}
                    onDelete={handleDeleteNote}
                  />
                )}

                {/* TAB 3: BROWSE EVERY RAW PDF PAGE */}
                {activeTab === 'pages' && (
                  <div className="space-y-3">
                    {!selectedDocId ? (
                      <p className="text-xs text-slate-500">
                        No source PDF linked to this node.
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={browsePageNum <= 1}
                              onClick={() => {
                                const next = Math.max(1, browsePageNum - 1);
                                setBrowsePageNum(next);
                                setPageInput(String(next));
                              }}
                              className="rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs disabled:opacity-40 cursor-pointer"
                            >
                              ← Prev
                            </button>
                            <form onSubmit={handlePageJump} className="flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                max={rawPage?.totalPages ?? graph.totalPages ?? undefined}
                                value={pageInput}
                                onChange={(e) => setPageInput(e.target.value)}
                                className="w-14 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-center"
                              />
                              <span className="text-[11px] text-slate-500">
                                / {rawPage?.totalPages ?? graph.totalPages ?? '?'}
                              </span>
                            </form>
                            <button
                              type="button"
                              disabled={
                                rawPage ? browsePageNum >= rawPage.totalPages : false
                              }
                              onClick={() => {
                                const next = browsePageNum + 1;
                                setBrowsePageNum(next);
                                setPageInput(String(next));
                              }}
                              className="rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs disabled:opacity-40 cursor-pointer"
                            >
                              Next →
                            </button>
                          </div>
                        </div>

                        {rawPageLoading && (
                          <p className="text-xs text-slate-500">Loading page {browsePageNum}…</p>
                        )}
                        {rawPageError && (
                          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                            {rawPageError}
                          </div>
                        )}
                        {!rawPageLoading && !rawPageError && rawPage && (
                          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-4">
                            {showRawText ? (
                              <pre className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words font-sans">
                                {rawPage.text}
                              </pre>
                            ) : (
                              <FormattedPdfContent text={rawPage.text} />
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-5 text-xs text-slate-500">
              Click any node on the graph to read its full PDF content and page references.
            </div>
          )}
        </aside>
        </>
      )}

      <MakeNotesModal
        isOpen={isMakeNotesModalOpen}
        nodeLabel={selectedNode?.label ?? ''}
        isGenerating={isMakingNotes}
        onClose={() => setIsMakeNotesModalOpen(false)}
        onConfirm={(opts) => void handleConfirmMakeNotes(opts)}
      />
    </div>
  );
}
