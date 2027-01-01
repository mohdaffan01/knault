import { useEffect, useState } from 'react';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { UploadDropzone } from './UploadDropzone';
import { UploadFileList } from './UploadFileList';
import { UploadFolderPicker } from './UploadFolderPicker';
import { mergeUniqueFiles, partitionIncomingFiles } from './uploadValidation';
import {MAX_UPLOAD_FILES} from './uploadValidation';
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

export function UploadModal(props: UploadModalProps) {
  if (!props.isOpen) return null;
  return <UploadModalContent {...props} />;
}

function UploadModalContent({
  folders,
  initialFolderId = null,
  onClose,
  onUpload,
}: UploadModalProps) {
  const hasInitialFolder = Boolean(
    initialFolderId && folders.some((f) => f.id === initialFolderId),
  );
  const [mode, setMode] = useState<'existing' | 'new'>(() =>
    hasInitialFolder || folders.length > 0 ? 'existing' : 'new',
  );
  const [selectedFolderId, setSelectedFolderId] = useState<string>(() => {
    if (hasInitialFolder && initialFolderId) return initialFolderId;
    return folders[0]?.id ?? '';
  });
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDescription, setNewFolderDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleFilesAdded = (incoming: FileList | File[]) => {
  const { validFiles, error: fileError } = partitionIncomingFiles(incoming);
  const merged = mergeUniqueFiles(files, validFiles);

  const limitError =
    merged.length > MAX_UPLOAD_FILES
      ? `You can upload up to ${MAX_UPLOAD_FILES} files at a time. Extra files were skipped.`
      : null;

  setFiles(merged.slice(0, MAX_UPLOAD_FILES));
  setError([fileError, limitError].filter(Boolean).join(' ') || null);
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
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 id="upload-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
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
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <UploadFolderPicker
            folders={folders}
            mode={mode}
            selectedFolderId={selectedFolderId}
            newFolderName={newFolderName}
            newFolderDescription={newFolderDescription}
            onModeChange={setMode}
            onSelectFolder={setSelectedFolderId}
            onNewFolderNameChange={setNewFolderName}
            onNewFolderDescriptionChange={setNewFolderDescription}
          />
          <UploadDropzone onFilesAdded={handleFilesAdded} />
          <UploadFileList
            files={files}
            onRemove={(idx) => setFiles((prev) => prev.filter((_, i) => i !== idx))}
          />

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>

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
              ? `Add ${files.length} File${files.length === 1 ? '' : 's'} to Folder`
              : 'Add to Folder'}
          </button>
        </div>
      </div>
    </div>
  );
}
