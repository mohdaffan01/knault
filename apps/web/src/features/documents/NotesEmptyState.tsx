interface NotesEmptyStateProps {
  onOpenUpload: () => void;
}

export function NotesEmptyState({ onOpenUpload }: NotesEmptyStateProps) {
  return (
    <div className="px-6 md:px-8">
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-14 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
          </svg>
        </div>
        <h2 className="text-base font-medium text-slate-800 dark:text-slate-200">
          No subject folders yet
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Click &ldquo;Upload content&rdquo; in the sidebar to create a folder and add
          one or more files for a subject.
        </p>
        <button
          type="button"
          onClick={onOpenUpload}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
        >
          Upload your first file
        </button>
      </div>
    </div>
  );
}
