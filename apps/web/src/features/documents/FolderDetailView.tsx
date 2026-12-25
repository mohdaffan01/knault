import type { SubjectFolder, VaultDocument } from '@knowledge-vault/shared';
import { DocumentRow } from './DocumentRow';

interface FolderDetailViewProps {
  folder: SubjectFolder;
  onBack: () => void;
  onOpenUpload: (folderId: string) => void;
  onOpenGraph: (folderId: string) => void;
  onRequestDeleteFolder: (folder: SubjectFolder) => void;
  onRequestDeleteDocument: (doc: VaultDocument) => void;
}

export function FolderDetailView({
  folder,
  onBack,
  onOpenUpload,
  onOpenGraph,
  onRequestDeleteFolder,
  onRequestDeleteDocument,
}: FolderDetailViewProps) {
  return (
    <div className="px-6 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            All Folders
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
                {folder.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {folder.description ||
                  `${folder.documents.length} PDF file(s) grouped for this subject`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {folder.documents.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenGraph(folder.id)}
              className="rounded-lg border border-indigo-400/60 dark:border-indigo-500/50 bg-indigo-50 dark:bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors cursor-pointer"
            >
              View Knowledge Graph
            </button>
          )}
          <button
            type="button"
            onClick={() => onRequestDeleteFolder(folder)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-400 hover:border-rose-400 dark:hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-300 transition-colors cursor-pointer"
          >
            Delete Folder
          </button>
          <button
            type="button"
            onClick={() => onOpenUpload(folder.id)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            + Add PDFs
          </button>
        </div>
      </div>

      {folder.documents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No PDFs in this folder yet.
          </p>
          <button
            type="button"
            onClick={() => onOpenUpload(folder.id)}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            Upload PDFs
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {folder.documents.map((doc) => (
            <DocumentRow
              key={doc.id}
              doc={doc}
              onRequestDelete={onRequestDeleteDocument}
            />
          ))}
        </div>
      )}
    </div>
  );
}
