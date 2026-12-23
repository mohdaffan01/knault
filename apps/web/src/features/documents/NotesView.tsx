import { useEffect, useState } from 'react';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal';
import { formatFileSize, formatShortDate, getFileBadge } from '../../lib/format';

interface ProcessingInfo {
  startedAt: number;
  estimatedSec: number;
}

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

function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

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
  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'folder'; folderId: string; name: string }
    | { type: 'document'; folderId: string; documentId: string; name: string }
    | null
  >(null);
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
      <div className="px-6 md:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <button
              type="button"
              onClick={() => onSelectFolder(null)}
              className="mb-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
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
              All Folders
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                <svg
                  className="h-5 w-5"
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
              </div>
              <div>
                <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
                  {activeFolder.name}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeFolder.description ||
                    `${activeFolder.documents.length} PDF file(s) grouped for this subject`}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeFolder.documents.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenGraph(activeFolder.id)}
                className="rounded-lg border border-indigo-400/60 dark:border-indigo-500/50 bg-indigo-50 dark:bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
              >
                View Knowledge Graph
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setPendingDelete({
                  type: 'folder',
                  folderId: activeFolder.id,
                  name: activeFolder.name,
                })
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-400 hover:border-rose-400 dark:hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-300 transition-colors cursor-pointer"
            >
              Delete Folder
            </button>
            <button
              type="button"
              onClick={() => onOpenUpload(activeFolder.id)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              + Add PDFs
            </button>
          </div>
        </div>

        {/* Files list inside folder */}
        {activeFolder.documents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No PDFs in this folder yet.
            </p>
            <button
              type="button"
              onClick={() => onOpenUpload(activeFolder.id)}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              Upload PDFs
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeFolder.documents.map((doc) => {
              const badge = getFileBadge(doc.name);
              return (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-4 py-3.5 shadow-sm dark:shadow-none"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {doc.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {formatFileSize(doc.size)}
                      {typeof doc.pageCount === 'number' && ` • ${doc.pageCount} pages`}
                      {typeof doc.chunkCount === 'number' && ` • ${doc.chunkCount} chunks`}
                      {' • Added '}
                      {formatShortDate(doc.uploadedAt)}
                    </div>
                    {doc.errorMessage && (
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                        {doc.errorMessage}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      doc.status === 'ready'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : doc.status === 'failed'
                          ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {doc.status}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: 'document',
                        folderId: activeFolder.id,
                        documentId: doc.id,
                        name: doc.name,
                      })
                    }
                    className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    aria-label={`Remove ${doc.name}`}
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}

        <ConfirmDeleteModal
          isOpen={pendingDelete !== null}
          title={
            pendingDelete?.type === 'folder' ? 'Delete Vault Folder?' : 'Delete Document?'
          }
          itemName={pendingDelete?.name ?? ''}
          warningText={
            pendingDelete?.type === 'folder'
              ? 'Are you sure you want to permanently delete this vault folder and all its documents?'
              : 'Are you sure you want to permanently delete this document?'
          }
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      </div>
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
        <div className="px-6 md:px-8">
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-14 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              <svg
                className="h-6 w-6"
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
            </div>
            <h2 className="text-base font-medium text-slate-800 dark:text-slate-200">
              No subject folders yet
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Click &ldquo;Upload content&rdquo; in the sidebar to create a folder and
              add one or more files for a subject.
            </p>
            <button
              type="button"
              onClick={() => onOpenUpload(null)}
              className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              Upload your first PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full">
          {/* Table Header */}
          <div className="grid grid-cols-[minmax(0,2fr)_130px_110px_130px] items-center gap-4 border-b border-slate-200 dark:border-slate-800 px-6 md:px-8 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Name</span>
            <span>Graph</span>
            <span>Files</span>
            <span className="text-right">Created</span>
          </div>

          {/* Folder Rows */}
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 border-b border-slate-200/80 dark:border-slate-800/80">
            {folders.map((folder) => {
              const hasFiles = folder.documents.length > 0;
              return (
                <div
                  key={folder.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectFolder(folder.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectFolder(folder.id);
                    }
                  }}
                  className="group grid grid-cols-[minmax(0,2fr)_130px_110px_130px] items-center gap-4 px-6 md:px-8 py-3 text-left transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  {/* Folder Name */}
                  <div className="flex items-center justify-between gap-3 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
                        <svg
                          className="h-3.5 w-3.5"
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
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 truncate transition-colors">
                          {folder.name}
                        </div>
                        {folder.description && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {folder.description}
                          </div>
                        )}
                      </div>
                    </div>

                    {processingFolders[folder.id] && (() => {
                      const info = processingFolders[folder.id];
                      const elapsedSec = Math.max(0, Math.floor((now - info.startedAt) / 1000));
                      const remainingSec = info.estimatedSec - elapsedSec;
                      return (
                        <span
                          className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-200 tabular-nums"
                          title={`Estimated ~${info.estimatedSec}s total`}
                        >
                          <span className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500/30 border-t-indigo-600 dark:border-t-indigo-300" />
                          {remainingSec > 0
                            ? `${formatDuration(elapsedSec)} · ~${remainingSec}s left`
                            : `${formatDuration(elapsedSec)} · Finalizing…`}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Graph Button */}
                  <div>
                    <button
                      type="button"
                      disabled={!hasFiles}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenGraph(folder.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-indigo-400/50 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <circle cx="12" cy="12" r="2.2" />
                        <circle cx="5.5" cy="6.5" r="1.8" />
                        <circle cx="18.5" cy="6.5" r="1.8" />
                        <circle cx="6.5" cy="18" r="1.8" />
                        <circle cx="18" cy="17.5" r="1.8" />
                        <path
                          strokeLinecap="round"
                          d="M10.4 10.6L6.9 7.7M13.6 10.6l3.5-2.9M10.6 13.6l-2.8 3M13.6 13.5l3 2.7"
                        />
                      </svg>
                      Graph
                    </button>
                  </div>

                  {/* File Count */}
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {folder.documents.length} File
                    {folder.documents.length === 1 ? '' : 's'}
                  </div>

                  {/* Created Date */}
                  <div className="text-right text-xs text-slate-500 dark:text-slate-400">
                    {formatShortDate(folder.createdAt)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
