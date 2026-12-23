import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from '../components/Logo';
import { Navbar } from '../components/Navbar';
import { SettingsModal } from '../components/SettingsModal';
import { Sidebar } from '../components/Sidebar';
import { UploadModal } from '../features/documents/UploadModal';
import type { VaultState } from '../hooks/useVaultState';
import { isEditableTarget } from '../lib/shortcuts';

const BANNER_STYLES = {
  info: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200',
  success:
    'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
  warning:
    'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200',
  error: 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200',
};

interface AppLayoutProps {
  vault: VaultState;
  onLogout?: () => void;
  children: ReactNode;
}

export function AppLayout({ vault, onLogout, children }: AppLayoutProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const {
    theme,
    setTheme,
    activeSection,
    setActiveSection,
    folders,
    selectedFolderId,
    setSelectedFolderId,
    activeGraph,
    setActiveGraph,
    createdNotes,
    isUploadOpen,
    setIsUploadOpen,
    uploadTargetFolderId,
    sidebarWidth,
    sidebarCollapsed,
    setSidebarCollapsed,
    statusBanner,
    setStatusBanner,
    quotaExceeded,
    setQuotaExceeded,
    totalFiles,
    activeFolderName,
    handleStartSidebarResize,
    handleOpenUpload,
    handleUpload,
    handleOpenGraph,
    handleOpenCreatedNotes,
  } = vault;

  const isFullBleedNotes = !activeGraph && activeSection === 'notes';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;

      const key = e.key.toLowerCase();
      if (!e.shiftKey && key === 'l') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      } else if (!e.shiftKey && e.key === ',') {
        e.preventDefault();
        setIsSettingsOpen((prev) => !prev);
      } else if (!e.shiftKey && key === 'u') {
        e.preventDefault();
        handleOpenUpload(selectedFolderId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleOpenUpload, selectedFolderId, setSidebarCollapsed]);

  return (
    <div className="relative h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors">
      {/* Left Sidebar + Draggable Resize/Collapse Handle */}
      {!sidebarCollapsed && (
        <>
          <Sidebar
            activeSection={activeSection}
            width={sidebarWidth}
            folders={folders}
            selectedFolderId={selectedFolderId}
            totalFolders={folders.length}
            totalFiles={totalFiles}
            totalCreatedNotes={createdNotes.length}
            onSelectNotes={() => {
              setActiveSection('notes');
              setSelectedFolderId(null);
              setActiveGraph(null);
            }}
            onSelectFolder={(folderId) => {
              setActiveSection('notes');
              setSelectedFolderId(folderId);
              setActiveGraph(null);
            }}
            onOpenGraph={handleOpenGraph}
            onSelectCreatedNotes={() => handleOpenCreatedNotes(null)}
            onOpenUpload={() => handleOpenUpload(selectedFolderId)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            quotaExceeded={quotaExceeded}
            onCollapse={() => setSidebarCollapsed(true)}
            onLogout={onLogout}
          />
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize or hide left sidebar"
            title="Drag to resize sidebar (drag far left to hide)"
            onPointerDown={handleStartSidebarResize}
            className="relative z-30 w-1.5 -ml-[3px] -mr-[3px] shrink-0 cursor-col-resize group hover:bg-indigo-500/40 active:bg-indigo-500/60 transition-colors"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-1 rounded-full bg-slate-300 dark:bg-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </>
      )}

      {/* Floating Logo — only needed on full-screen graph view when Navbar is hidden */}
      {sidebarCollapsed && activeGraph && (
        <button
          type="button"
          onClick={() => setSidebarCollapsed(false)}
          title="Show sidebar (Ctrl+L)"
          aria-label="Show sidebar"
          className="app-no-drag fixed top-2.5 left-3 z-40 rounded-xl shadow-md hover:scale-105 transition-transform cursor-pointer"
        >
          <Logo size={36} className="pointer-events-none" />
        </button>
      )}

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {!activeGraph && (
          <Navbar
            sidebarCollapsed={sidebarCollapsed}
            onShowSidebar={() => setSidebarCollapsed(false)}
            currentFolderName={
              activeSection === 'created-notes' ? 'Created Notes' : activeFolderName
            }
          />
        )}

        <main
          className={`flex-1 min-w-0 ${
            activeGraph
              ? 'overflow-hidden p-0'
              : isFullBleedNotes
                ? 'overflow-y-auto'
                : 'p-6 md:p-8 overflow-y-auto'
          }`}
        >
          <div
            className={
              activeGraph
                ? 'h-full w-full min-w-0'
                : isFullBleedNotes
                  ? 'w-full space-y-4'
                  : 'max-w-6xl mx-auto space-y-4'
            }
          >
            {statusBanner && !activeGraph && (
              <div
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
                  isFullBleedNotes ? 'mx-6 md:mx-8 mt-4 ' : ''
                }${BANNER_STYLES[statusBanner.type]}`}
              >
                <span>{statusBanner.message}</span>
                <button
                  type="button"
                  onClick={() => setStatusBanner(null)}
                  className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Dismiss message"
                >
                  ×
                </button>
              </div>
            )}

            {children}
          </div>
        </main>
      </div>

      <UploadModal
        isOpen={isUploadOpen}
        folders={folders}
        initialFolderId={uploadTargetFolderId}
        onClose={() => setIsUploadOpen(false)}
        onUpload={handleUpload}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        theme={theme}
        onSetTheme={setTheme}
        onQuotaStatusChange={setQuotaExceeded}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
