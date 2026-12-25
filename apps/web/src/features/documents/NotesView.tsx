import { useEffect, useState } from 'react';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { FolderDetailView } from './FolderDetailView';
import { FolderTableRow } from './FolderTableRow';
import type { ProcessingInfo } from './FolderTableRow';
import { NotesEmptyState } from './NotesEmptyState';

interface NotesViewProps {
  folders: SubjectFolder[];
  selectedFolderId: string | null;
  processingFolders?: Record<string, ProcessingInfo>;
  onSelectFolder: (folderId: string | null) => void;
  onOpenUpload: (folderId?: string | null) => void;
  onOpenGraph: (folderId: string) => void;
  onDeleteDocument: (folderId: string, documentId: string) => void;
  onDeleteFolder: (folderId: string) => void;
}

type PendingDelete =
  | { type: 'folder'; folderId: string; name: string }
  | { type: 'document'; folderId: string; documentId: string; name: string };

export function NotesView({
  folders,
  selectedFolderId,
  processingFolders = {},
  onSelectFolder,
  onOpenUpload,
  onOpenGraph,
  onDeleteDocument,
  onDeleteFolder,
}: NotesViewProps) {
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const hasProcessing = Object.keys(processingFolders).length > 0;

  useEffect(() => {
    if (!hasProcessing) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasProcessing]);

  const activeFolder = folders.find((f) => f.id === selectedFolderId) ?? null;

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === 'folder') {
      onDeleteFolder(pendingDelete.folderId);
    } else {
      onDeleteDocument(pendingDelete.folderId, pendingDelete.documentId);
    }
    setPendingDelete(null);
  };

  if (activeFolder) {
    return (
      <>
        <FolderDetailView
          folder={activeFolder}
          onBack={() => onSelectFolder(null)}
          onOpenUpload={(folderId) => onOpenUpload(folderId)}
          onOpenGraph={onOpenGraph}
          onRequestDeleteFolder={(folder) =>
            setPendingDelete({ type: 'folder', folderId: folder.id, name: folder.name })
          }
          onRequestDeleteDocument={(doc) =>
            setPendingDelete({
              type: 'document',
              folderId: activeFolder.id,
              documentId: doc.id,
              name: doc.name,
            })
          }
        />
        <ConfirmDeleteModal
          isOpen={pendingDelete !== null}
          title={pendingDelete?.type === 'folder' ? 'Delete Vault Folder?' : 'Delete Document?'}
          itemName={pendingDelete?.name ?? ''}
          warningText={
            pendingDelete?.type === 'folder'
              ? 'Are you sure you want to permanently delete this vault folder and all its documents?'
              : 'Are you sure you want to permanently delete this document?'
          }
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      </>
    );
  }

  return (
    <div className="py-6 space-y-5">
      <div className="px-6 md:px-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize multiple PDFs per subject folder for unified AI knowledge graphs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenUpload(null)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
        >
          + Upload content
        </button>
      </div>

      {folders.length === 0 ? (
        <NotesEmptyState onOpenUpload={() => onOpenUpload(null)} />
      ) : (
        <div className="w-full">
          <div className="grid grid-cols-[minmax(0,2fr)_130px_110px_130px] items-center gap-4 border-b border-slate-200 dark:border-slate-800 px-6 md:px-8 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Name</span>
            <span>Graph</span>
            <span>Files</span>
            <span className="text-right">Created</span>
          </div>

          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 border-b border-slate-200/80 dark:border-slate-800/80">
            {folders.map((folder) => (
              <FolderTableRow
                key={folder.id}
                folder={folder}
                processing={processingFolders[folder.id]}
                now={now}
                onSelect={onSelectFolder}
                onOpenGraph={onOpenGraph}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
