import type { SubjectFolder } from '@knowledge-vault/shared';
import { Logo } from './Logo';
import { SidebarFooter } from './sidebar/SidebarFooter';
import { SidebarNav } from './sidebar/SidebarNav';
import { SidebarVaultList } from './sidebar/SidebarVaultList';

interface SidebarProps {
  activeSection: 'notes' | 'created-notes';
  width: number;
  folders: SubjectFolder[];
  selectedFolderId: string | null;
  totalFolders: number;
  totalFiles: number;
  totalCreatedNotes: number;
  onSelectNotes: () => void;
  onSelectFolder: (folderId: string) => void;
  onOpenGraph: (folderId: string) => void;
  onSelectCreatedNotes: () => void;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  quotaExceeded?: boolean;
  onCollapse: () => void;
  onLogout?: () => void;
}

export function Sidebar({
  activeSection,
  width,
  folders,
  selectedFolderId,
  totalFolders,
  totalFiles,
  totalCreatedNotes,
  onSelectNotes,
  onSelectFolder,
  onOpenGraph,
  onSelectCreatedNotes,
  onOpenUpload,
  onOpenSettings,
  quotaExceeded = false,
  onCollapse,
  onLogout,
}: SidebarProps) {
  return (
    <aside
      style={{ width }}
      className="h-full shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-4 pt-3 pb-4 flex flex-col gap-5 transition-colors overflow-hidden select-none"
    >
      <button
        type="button"
        onClick={onCollapse}
        title="Hide sidebar (Ctrl+L)"
        className="w-full text-left px-1 py-1 flex items-center gap-2.5 hover:opacity-85 transition-opacity cursor-pointer"
      >
        <Logo size={32} className="shrink-0" />
        <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white truncate">
          knault
        </span>
      </button>

      <SidebarNav
        activeSection={activeSection}
        totalFolders={totalFolders}
        totalCreatedNotes={totalCreatedNotes}
        onSelectNotes={onSelectNotes}
        onSelectCreatedNotes={onSelectCreatedNotes}
        onOpenUpload={onOpenUpload}
      />

      <SidebarVaultList
        activeSection={activeSection}
        folders={folders}
        selectedFolderId={selectedFolderId}
        onSelectFolder={onSelectFolder}
        onOpenGraph={onOpenGraph}
      />

      <SidebarFooter
        totalFolders={totalFolders}
        totalFiles={totalFiles}
        quotaExceeded={quotaExceeded}
        onOpenSettings={onOpenSettings}
        onLogout={onLogout}
      />
    </aside>
  );
}
