import type { FormEvent, PointerEvent as ReactPointerEvent, Ref } from 'react';
import type {
  KnowledgeNode,
  NodeContentResponse,
  StickyNote,
  StickyNoteColor,
} from '@knowledge-vault/shared';
import type { DocumentPageResponse, RagSearchMatch } from '../../lib/api';
import { GraphExplorerHeader } from './GraphExplorerHeader';
import type { ExplorerTab } from './GraphExplorerHeader';
import { GraphNodeContentTab } from './GraphNodeContentTab';
import { GraphPagesTab } from './GraphPagesTab';
import { GraphSearchMatches } from './GraphSearchMatches';
import { GraphSummaryTab } from './GraphSummaryTab';
import { StickyNotesPanel } from './StickyNotesPanel';

interface GraphExplorerPanelProps {
  panelRef: Ref<HTMLElement>;
  width: number;
  selectedNode: KnowledgeNode | null;
  selectedChildren: KnowledgeNode[];
  selectedDocId: string | null;
  totalGraphPages?: number;
  isCompleted: boolean;
  isMakingNotes: boolean;
  makeNotesError: string | null;
  createdNoteFeedback: { noteId: string; filename: string } | null;
  activeTab: ExplorerTab;
  showRawText: boolean;
  searchError: string | null;
  searchResults: RagSearchMatch[] | null;
  selectedNodeNotes: StickyNote[];
  nodeContent: NodeContentResponse | null;
  contentLoading: boolean;
  contentError: string | null;
  browsePageNum: number;
  pageInput: string;
  rawPage: DocumentPageResponse | null;
  rawPageLoading: boolean;
  rawPageError: string | null;
  onStartResize: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onHidePanel: () => void;
  onOpenMakeNotes: () => void;
  onToggleCompleted: (nodeId: string) => void;
  onOpenCreatedNotes: (noteId: string) => void;
  onSelectTab: (tab: ExplorerTab) => void;
  onToggleRawText: () => void;
  onSelectAndExpand: (nodeId: string) => void;
  onClearSearchResults: () => void;
  onOpenPageInBrowser: (pageNumber: number) => void;
  onPageInputChange: (value: string) => void;
  onPageJump: (e: FormEvent) => void;
  onGoToPage: (pageNumber: number) => void;
  onCreateNote: (content: string, color: StickyNoteColor) => Promise<void>;
  onUpdateNote: (noteId: string, patch: { content?: string; color?: StickyNoteColor }) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
}

/**
 * Side panel with the selected node's content, summary, sticky notes and pages.
 * `panelRef` points at the focusable <aside> so Enter/Space on the graph can move focus here (#67).
 */
export function GraphExplorerPanel(props: GraphExplorerPanelProps) {
  const { width, selectedNode, selectedChildren, activeTab } = props;

  return (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize or hide notes panel"
        title="Drag to resize panel (drag far right to hide)"
        onPointerDown={props.onStartResize}
        className="relative z-30 w-1.5 -ml-[3px] -mr-[3px] shrink-0 cursor-col-resize group hover:bg-indigo-500/40 active:bg-indigo-500/60 transition-colors"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-1 rounded-full bg-slate-300 dark:bg-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      <aside
        ref={props.panelRef}
        tabIndex={-1}
        aria-label="Node details"
        style={{ width }}
        className="shrink-0 min-w-0 h-full flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 overflow-hidden"
      >
        {selectedNode ? (
          <>
            <GraphExplorerHeader
              nodeLabel={selectedNode.label}
              isCompleted={props.isCompleted}
              isMakingNotes={props.isMakingNotes}
              stickyCount={props.selectedNodeNotes.length}
              activeTab={activeTab}
              makeNotesError={props.makeNotesError}
              createdNoteFeedback={props.createdNoteFeedback}
              onHidePanel={props.onHidePanel}
              onOpenMakeNotes={props.onOpenMakeNotes}
              onToggleCompleted={() => props.onToggleCompleted(selectedNode.id)}
              onOpenCreatedNotes={props.onOpenCreatedNotes}
              onSelectTab={props.onSelectTab}
            />

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {props.searchError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                  {props.searchError}
                </div>
              )}

              {props.searchResults && (
                <GraphSearchMatches
                  results={props.searchResults}
                  onClear={props.onClearSearchResults}
                  onOpenPage={props.onOpenPageInBrowser}
                />
              )}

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
                        onClick={() => props.onSelectAndExpand(child.id)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                      >
                        {child.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'full' && (
                <GraphNodeContentTab
                  nodeContent={props.nodeContent}
                  loading={props.contentLoading}
                  error={props.contentError}
                  showRawText={props.showRawText}
                  onToggleRawText={props.onToggleRawText}
                  onOpenPageViewer={props.onOpenPageInBrowser}
                />
              )}

              {activeTab === 'summary' && (
                <GraphSummaryTab node={selectedNode} onOpenPage={props.onOpenPageInBrowser} />
              )}

              {activeTab === 'sticky' && (
                <StickyNotesPanel
                  notes={props.selectedNodeNotes}
                  onCreate={props.onCreateNote}
                  onUpdate={props.onUpdateNote}
                  onDelete={props.onDeleteNote}
                />
              )}

              {activeTab === 'pages' && (
                <GraphPagesTab
                  selectedDocId={props.selectedDocId}
                  totalGraphPages={props.totalGraphPages}
                  browsePageNum={props.browsePageNum}
                  pageInput={props.pageInput}
                  rawPage={props.rawPage}
                  loading={props.rawPageLoading}
                  error={props.rawPageError}
                  showRawText={props.showRawText}
                  onPageInputChange={props.onPageInputChange}
                  onPageJump={props.onPageJump}
                  onGoToPage={props.onGoToPage}
                />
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
  );
}
