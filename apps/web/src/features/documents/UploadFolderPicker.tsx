import type { SubjectFolder } from '@knowledge-vault/shared';

interface UploadFolderPickerProps {
  folders: SubjectFolder[];
  mode: 'existing' | 'new';
  selectedFolderId: string;
  newFolderName: string;
  newFolderDescription: string;
  onModeChange: (mode: 'existing' | 'new') => void;
  onSelectFolder: (folderId: string) => void;
  onNewFolderNameChange: (value: string) => void;
  onNewFolderDescriptionChange: (value: string) => void;
}

export function UploadFolderPicker({
  folders,
  mode,
  selectedFolderId,
  newFolderName,
  newFolderDescription,
  onModeChange,
  onSelectFolder,
  onNewFolderNameChange,
  onNewFolderDescriptionChange,
}: UploadFolderPickerProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
          1. Subject Folder
        </label>
        {folders.length > 0 && (
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onModeChange('existing')}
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
              onClick={() => onModeChange('new')}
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
                onClick={() => onSelectFolder(folder.id)}
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-950 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <svg
                  className={`h-5 w-5 shrink-0 ${
                    selected ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                </svg>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{folder.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {folder.documents.length} PDF{folder.documents.length === 1 ? '' : 's'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-4">
          <div>
            <label htmlFor="new-folder-name" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Folder / Subject Name *
            </label>
            <input
              id="new-folder-name"
              type="text"
              value={newFolderName}
              onChange={(e) => onNewFolderNameChange(e.target.value)}
              placeholder="e.g., Operating Systems, DBMS, Physics Unit 1"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="new-folder-desc" className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Description (optional)
            </label>
            <input
              id="new-folder-desc"
              type="text"
              value={newFolderDescription}
              onChange={(e) => onNewFolderDescriptionChange(e.target.value)}
              placeholder="e.g., Semester 4 lecture slides and textbook chapters"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
