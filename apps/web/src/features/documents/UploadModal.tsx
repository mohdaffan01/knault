import { useEffect, useRef, useState } from 'react';
import type { DragEvent, ChangeEvent } from 'react';
import type { SubjectFolder } from '@knowledge-vault/shared';
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_FILE_INPUT,
  formatFileSize,
  getFileBadge,
} from '../../lib/format';

interface UploadModalProps {
  isOpen: boolean;
  folders: SubjectFolder[];
  initialFolderId?: string | null;
  onClose: () => void;
  onUpload: (payload: {
    folderId: string | null;
    newFolderName: string;
    newFolderDescription: string;
    files: File[];
  }) => void;
}

export function UploadModal({
  isOpen,
  folders,
  initialFolderId = null,
  onClose,
  onUpload,
}: UploadModalProps) {
  const [mode, setMode] = useState<'existing' | 'new'>(
    folders.length > 0 ? 'existing' : 'new',
  );
  const [selectedFolderId, setSelectedFolderId] = useState<string>(
    initialFolderId ?? folders[0]?.id ?? '',
  );
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDescription, setNewFolderDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (initialFolderId && folders.some((f) => f.id === initialFolderId)) {
      setMode('existing');
      setSelectedFolderId(initialFolderId);
    } else if (folders.length > 0) {
      setMode('existing');
      setSelectedFolderId(folders[0].id);
    } else {
      setMode('new');
      setSelectedFolderId('');
    }
    setNewFolderName('');
    setNewFolderDescription('');
    setFiles([]);
    setError(null);
    setIsDragging(false);
  }, [isOpen, initialFolderId, folders]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const addIncomingFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const validFiles: File[] = [];
    let rejectedCount = 0;
    let legacyPptCount = 0;

    for (const file of list) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.ppt')) {
        legacyPptCount += 1;
        continue;
      }
      const isSupported = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (isSupported) {
        validFiles.push(file);
      } else {
        rejectedCount += 1;
      }
    }

    if (legacyPptCount > 0) {
      setError(
        'Legacy binary .ppt is not supported directly. Please save as .pptx or .pdf.',
      );
    } else if (rejectedCount > 0) {
      setError(
        `Supported: PDF, MD, TXT, DOCX, PPTX. Skipped ${rejectedCount} unsupported file(s).`,
      );
    } else {
      setError(null);
    }

    if (validFiles.length > 0) {
      setFiles((prev) => {
        const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
        const uniqueNew = validFiles.filter(
          (f) => !existingKeys.has(`${f.name}-${f.size}`),
        );
        return [...prev, ...uniqueNew];
      });
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      addIncomingFiles(event.target.files);
      event.target.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files) {
      addIncomingFiles(event.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (mode === 'new' && !newFolderName.trim()) {
      setError('Please enter a folder name for this subject.');
      return;
    }
    if (mode === 'existing' && !selectedFolderId) {
      setError('Please select a folder or create a new one.');
      return;
    }
    if (files.length === 0) {
      setError('Please add at least one PDF file.');
      return;
    }

    onUpload({
      folderId: mode === 'existing' ? selectedFolderId : null,
      newFolderName: newFolderName.trim(),
      newFolderDescription: newFolderDescription.trim(),
      files,
    });
    onClose();
  };

  const canSubmit =
    files.length > 0 &&
    (mode === 'existing' ? Boolean(selectedFolderId) : Boolean(newFolderName.trim()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2
              id="upload-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Upload Notes (PDF)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Group multiple PDFs of the same subject inside one folder for AI notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Folder selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                1. Subject Folder
              </label>
              {folders.length > 0 && (
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('existing')}
                    className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      mode === 'existing'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Existing Folder
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('new')}
                    className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      mode === 'new'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    + New Folder
                  </button>
                </div>
              )}
            </div>

            {mode === 'existing' && folders.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {folders.map((folder) => {
                  const selected = selectedFolderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setSelectedFolderId(folder.id)}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-950 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <svg
                        className={`h-5 w-5 shrink-0 ${
                          selected
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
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
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {folder.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {folder.documents.length} PDF
                          {folder.documents.length === 1 ? '' : 's'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-4">
                <div>
                  <label
                    htmlFor="new-folder-name"
                    className="block text-xs text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Folder / Subject Name *
                  </label>
                  <input
                    id="new-folder-name"
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="e.g., Operating Systems, DBMS, Physics Unit 1"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-folder-desc"
                    className="block text-xs text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Description (optional)
                  </label>
                  <input
                    id="new-folder-desc"
                    type="text"
                    value={newFolderDescription}
                    onChange={(e) => setNewFolderDescription(e.target.value)}
                    placeholder="e.g., Semester 4 lecture slides and textbook chapters"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* PDF Dropzone */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              2. Add Files (PDF, MD, TXT, DOCX, PPTX)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILE_INPUT}
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <svg
                  className="h-5 w-5"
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
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Drag & drop files here, or{' '}
                <span className="text-indigo-600 dark:text-indigo-400 underline">
                  browse
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Supports .pdf, .md, .txt, .docx, .pptx (multiple files allowed)
              </p>
            </div>
          </div>

          {/* Selected files list */}
          {files.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Selected files ({files.length})
              </div>
              <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {files.map((file, idx) => {
                  const badge = getFileBadge(file.name);
                  return (
                  <li
                    key={`${file.name}-${file.size}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="truncate text-slate-800 dark:text-slate-200">
                        {file.name}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(idx)}
                      className="shrink-0 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      aria-label={`Remove ${file.name}`}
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
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </li>
                  );
                })}
              </ul>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {files.length > 0
              ? `Add ${files.length} PDF${files.length === 1 ? '' : 's'} to Folder`
              : 'Add to Folder'}
          </button>
        </div>
      </div>
    </div>
  );
}
