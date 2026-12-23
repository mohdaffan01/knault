import { useState } from 'react';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { Logo } from './Logo';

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
  const [isVaultOpen, setIsVaultOpen] = useState(true);

  return (
    <aside
      style={{ width }}
      className="h-full shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-4 pt-3 pb-4 flex flex-col gap-5 transition-colors overflow-hidden select-none"
    >
      {/* Logo — clicking hides the sidebar; floating logo brings it back */}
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

      {/* Navigation */}
      <nav className="flex flex-col gap-2">
        {/* Upload content trigger */}
        <button
          type="button"
          onClick={onOpenUpload}
          title="Upload content (Ctrl+U)"
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-400 dark:border-indigo-500/50 bg-indigo-50/70 dark:bg-indigo-500/10 px-4 py-3 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 hover:text-indigo-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <svg
            className="h-4 w-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12V4m0 0l-4 4m4-4l4 4"
            />
          </svg>
          <span className="truncate">Upload content</span>
        </button>

        <button
          type="button"
          onClick={onSelectNotes}
          className={`w-full flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors border cursor-pointer ${
            activeSection === 'notes'
              ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/40 text-indigo-950 dark:text-white'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <svg
              className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
              />
            </svg>
            <span className="truncate">Notes</span>
          </span>
          <span className="shrink-0 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-transparent px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
            {totalFolders}
          </span>
        </button>

        <button
          type="button"
          onClick={onSelectCreatedNotes}
          className={`w-full flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors border cursor-pointer ${
            activeSection === 'created-notes'
              ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/40 text-indigo-950 dark:text-white'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <svg
              className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <span className="truncate">Created Notes</span>
          </span>
          <span className="shrink-0 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-transparent px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
            {totalCreatedNotes}
          </span>
        </button>
      </nav>

      {/* Vault (Folders) section */}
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
                    <svg
                      className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
                      />
                    </svg>
                    <span className="truncate">{folder.name}</span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Bottom actions & stats */}
      <div className="mt-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings (Ctrl+,)"
          className="w-full flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/40 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <svg
            className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <span className="truncate">Settings</span>
          {quotaExceeded && (
            <span
              className="ml-auto rounded-full bg-rose-500/15 border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300"
              title="API quota / rate limit reached"
            >
              Quota
            </span>
          )}
        </button>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/50 p-3.5 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center justify-between">
            <span>Folders</span>
            <span className="font-medium text-slate-900 dark:text-slate-200">{totalFolders}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span>Total Files</span>
            <span className="font-medium text-slate-900 dark:text-slate-200">{totalFiles}</span>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="mt-3 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Log out
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
