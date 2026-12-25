import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react';
import type {
  GeneratedNote,
  KnowledgeGraph,
  KnowledgeNode,
  NoteStyle,
} from '@knowledge-vault/shared';
import { MakeNotesModal } from '../notes/MakeNotesModal';
import { GraphExplorerPanel } from './GraphExplorerPanel';
import type { ExplorerTab } from './GraphExplorerHeader';
import { GraphExportMenu } from './GraphExportMenu';
import { GraphFloatingControls } from './GraphFloatingControls';
import { NODE_COLOR_PALETTE, ROOT_NODE_COLOR, TreeNode } from './TreeNode';
import { useGraphFlow } from './useGraphFlow';
import { useGraphPanelResize } from './useGraphPanelResize';
import { useGraphProgress } from './useGraphProgress';
import { useGraphSearch } from './useGraphSearch';
import { useGraphStickyNotes } from './useGraphStickyNotes';
import { useMakeNotesAction } from './useMakeNotesAction';
import { useNodeContent } from './useNodeContent';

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

const NODE_TYPES = { treeNode: TreeNode };

export function KnowledgeGraphView({
  graph,
  sidebarCollapsed,
  defaultDocumentId = null,
  onMakeNotes,
  onOpenCreatedNotes,
  onBack,
}: KnowledgeGraphViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(graph.nodes[0]?.id ?? null);
  const [activeTab, setActiveTab] = useState<ExplorerTab>('full');
  const [showRawText, setShowRawText] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const panel = useGraphPanelResize(containerRef);
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes]);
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

  useEffect(() => {
    setSelectedNodeId((prev) =>
      prev && graph.nodes.some((n) => n.id === prev) ? prev : (graph.nodes[0]?.id ?? null),
    );
  }, [graph]);

  const progress = useGraphProgress(graph.folderId, nodeById, childrenByParent);
  const openStickyTab = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId);
      panel.setPanelHidden(false);
      setActiveTab('sticky');
    },
    [panel.setPanelHidden],
  );
  const sticky = useGraphStickyNotes(graph.folderId, selectedNodeId, openStickyTab);
  const flow = useGraphFlow({
    graph,
    nodeById,
    childrenByParent,
    completedIds: progress.completedIds,
    selectedNodeId,
    notesByNode: sticky.notesByNode,
    openNotePopoverNodeId: sticky.openNotePopoverNodeId,
    onToggleNotePopover: sticky.toggleNotePopover,
    onCloseNotePopover: sticky.closeNotePopover,
  });

  const search = useGraphSearch(graph, (matchedIds) => {
    flow.expandAncestors(matchedIds);
    const first = Array.from(matchedIds)[0];
    if (first) setSelectedNodeId(first);
    panel.setPanelHidden(false);
  });

  const selectedNode = selectedNodeId ? (nodeById.get(selectedNodeId) ?? null) : null;
  const selectedDocId = selectedNode?.documentId || defaultDocumentId || null;
  const selectedChildren = selectedNode ? (childrenByParent.get(selectedNode.id) ?? []) : [];
  const content = useNodeContent(graph, selectedNode, selectedDocId, activeTab === 'pages');
  const makeNotes = useMakeNotesAction(graph.folderId, selectedNodeId, onMakeNotes);

  return (
    <div ref={containerRef} className="relative flex h-full w-full min-w-0 overflow-hidden">
      <div className="relative flex-1 min-w-0 h-full overflow-hidden">
        <ReactFlow
          nodes={flow.flowNodes}
          edges={flow.flowEdges}
          nodeTypes={NODE_TYPES}
          proOptions={{ hideAttribution: true }}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          minZoom={0.12}
          maxZoom={2}
          onPaneClick={() => {
            sticky.closeNotePopover();
            setIsExportOpen(false);
          }}
          onNodeClick={(_event, node) => {
            setSelectedNodeId(node.id);
            panel.setPanelHidden(false);
          }}
        >
          <Background gap={22} size={1} />
          <Controls />
          <MiniMap
            zoomable
            pannable
            nodeColor={(node) => {
              const colorIdx = flow.nodeColorMap.get(node.id) ?? -1;
              return colorIdx < 0
                ? ROOT_NODE_COLOR.minimap
                : NODE_COLOR_PALETTE[colorIdx % NODE_COLOR_PALETTE.length].minimap;
            }}
          />
        </ReactFlow>

        <GraphFloatingControls
          sidebarCollapsed={sidebarCollapsed}
          panelHidden={panel.panelHidden}
          searchQuery={search.searchQuery}
          isSearching={search.isSearching}
          onBack={onBack}
          onExpandAll={flow.expandAll}
          onCollapseAll={flow.collapseAll}
          onSearchQueryChange={search.setSearchQuery}
          onSearchSubmit={(e) => void search.handleSearch(e)}
          onShowPanel={() => panel.setPanelHidden(false)}
        />

        <GraphExportMenu
          graph={graph}
          flowNodes={flow.flowNodes}
          flowEdges={flow.flowEdges}
          isOpen={isExportOpen}
          onToggle={() => setIsExportOpen((prev) => !prev)}
          onClose={() => setIsExportOpen(false)}
        />
      </div>

      {!panel.panelHidden && (
        <GraphExplorerPanel
          width={panel.panelWidth}
          selectedNode={selectedNode}
          selectedChildren={selectedChildren}
          selectedDocId={selectedDocId}
          totalGraphPages={graph.totalPages}
          isCompleted={selectedNode ? progress.completedIds.has(selectedNode.id) : false}
          isMakingNotes={makeNotes.isMakingNotes}
          makeNotesError={makeNotes.makeNotesError}
          createdNoteFeedback={makeNotes.createdNoteFeedback}
          activeTab={activeTab}
          showRawText={showRawText}
          searchError={search.searchError}
          searchResults={search.searchResults}
          selectedNodeNotes={sticky.selectedNodeNotes}
          nodeContent={content.nodeContent}
          contentLoading={content.contentLoading}
          contentError={content.contentError}
          browsePageNum={content.browsePageNum}
          pageInput={content.pageInput}
          rawPage={content.rawPage}
          rawPageLoading={content.rawPageLoading}
          rawPageError={content.rawPageError}
          onStartResize={panel.handleStartPanelResize}
          onHidePanel={() => panel.setPanelHidden(true)}
          onOpenMakeNotes={() => makeNotes.setIsModalOpen(true)}
          onToggleCompleted={progress.toggleCompleted}
          onOpenCreatedNotes={(noteId) => onOpenCreatedNotes(noteId)}
          onSelectTab={setActiveTab}
          onToggleRawText={() => setShowRawText((prev) => !prev)}
          onSelectAndExpand={(nodeId) => {
            setSelectedNodeId(nodeId);
            flow.expandAncestors([nodeId]);
          }}
          onClearSearchResults={() => search.setSearchResults(null)}
          onOpenPageInBrowser={(page) => {
            content.goToPage(page);
            setActiveTab('pages');
          }}
          onPageInputChange={content.setPageInput}
          onPageJump={content.handlePageJump}
          onGoToPage={content.goToPage}
          onCreateNote={sticky.createNote}
          onUpdateNote={sticky.updateNote}
          onDeleteNote={sticky.deleteNote}
        />
      )}

      <MakeNotesModal
        isOpen={makeNotes.isModalOpen}
        nodeLabel={selectedNode?.label ?? ''}
        isGenerating={makeNotes.isMakingNotes}
        onClose={() => makeNotes.setIsModalOpen(false)}
        onConfirm={(opts) => void makeNotes.confirmMakeNotes(opts)}
      />
    </div>
  );
}
