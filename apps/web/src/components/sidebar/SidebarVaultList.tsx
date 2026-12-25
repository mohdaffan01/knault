import { useState } from 'react';
import type { SubjectFolder } from '@knowledge-vault/shared';

interface SidebarVaultListProps {
  activeSection: 'notes' | 'created-notes';
  folders: SubjectFolder[];
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string) => void;
  onOpenGraph: (folderId: string) => void;
}

export function SidebarVaultList({
  activeSection,
  folders,
  selectedFolderId,
  onSelectFolder,
  onOpenGraph,
}: SidebarVaultListProps) {
  const [isVaultOpen, setIsVaultOpen] = useState(true);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <button
        type="button"
        onClick={() => setIsVaultOpen((prev) => !prev)}
        aria-expanded={isVaultOpen}
        className="w-full flex items-center gap-1.5 px-2 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
      >
        <span>Vault</span>
        <svg
          className={`h-3.5 w-3.5 transition-transform duration-150 ${
            isVaultOpen ? 'rotate-0' : '-rotate-90'
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isVaultOpen && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-0.5 pr-1">
          {folders.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-slate-400 dark:text-slate-500">
              No folders yet
            </p>
          ) : (
            folders.map((folder) => {
              const isSelected =
                activeSection === 'notes' && selectedFolderId === folder.id;
              const hasFiles = folder.documents.length > 0;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() =>
                    hasFiles ? onOpenGraph(folder.id) : onSelectFolder(folder.id)
                  }
                  className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors text-left cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-slate-800/80 text-indigo-950 dark:text-white font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <svg className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                  </svg>
                  <span className="truncate">{folder.name}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
