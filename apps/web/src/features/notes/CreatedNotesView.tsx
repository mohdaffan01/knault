import { useState } from 'react';
import type { GeneratedNote } from '@knowledge-vault/shared';
import { triggerMarkdownDownload } from '../../lib/api';
import { formatShortDate } from '../../lib/format';
import { MarkdownView } from './MarkdownView';

interface CreatedNotesViewProps {
  notes: GeneratedNote[];
  selectedNoteId: string | null;
  onSelectNote: (noteId: string | null) => void;
  onDeleteNote: (noteId: string) => void;
}

function CreatedNoteDetail({
  note,
  onSelectNote,
  onDeleteNote,
}: {
  note: GeneratedNote;
  onSelectNote: (noteId: string | null) => void;
  onDeleteNote: (noteId: string) => void;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const [copyStatus,setCopyStatus]= useState<'idle'| 'copied'|'error'>('idle');

  async function handleCopyMarkdown(){
    try{
      await navigator.clipboard.writeText(note.markdown);
      setCopyStatus('copied');
      }catch{
      setCopyStatus('error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <button
            type="button"
            onClick={() => onSelectNote(null)}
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
            All Created Notes
          </button>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            {note.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {note.folderName} • {note.filename} • Created{' '}
            {formatShortDate(note.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRaw((prev) => !prev)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {showRaw ? 'Preview' : 'Raw .md'}
          </button>
<button
  type="button"
  onClick={handleCopyMarkdown}
  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
>
  {copyStatus === 'copied'
    ? 'Copied!'
    : copyStatus === 'error'
      ? 'Copy failed'
      : 'Copy Markdown'}
</button>

          <button
            type="button"
            onClick={() =>
              triggerMarkdownDownload(note.filename, note.markdown)
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"
              />
            </svg>
            Download .md
          </button>
          <button
            type="button"
            onClick={() => onDeleteNote(note.id)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-300 transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6">
        {showRaw ? (
          <pre className="text-xs leading-relaxed font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words">
            {note.markdown}
          </pre>
        ) : (
          <MarkdownView markdown={note.markdown} />
        )}
      </div>
    </div>
  );
}

export function CreatedNotesView({
  notes,
  selectedNoteId,
  onSelectNote,
  onDeleteNote,
}: CreatedNotesViewProps) {
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('');

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) ?? null;

  if (activeNote) {
    return (
      <CreatedNoteDetail
        key={activeNote.id}
        note={activeNote}
        onSelectNote={onSelectNote}
        onDeleteNote={onDeleteNote}
      />
    );
  }

  const folders = [...new Set(notes.map((note) => note.folderName))].sort();
  const currentFolder = folders.includes(folder) ? folder : '';
  const search = query.trim().toLowerCase();
  const filteredNotes = notes.filter(
    (note) =>
      (!currentFolder || currentFolder === note.folderName) &&
      [note.title, note.folderName, note.style].some((field) =>
        field?.toLowerCase().includes(search),
      ),
  );
  const fieldClass = 'min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white focus-visible:outline-indigo-500';

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Created Notes
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Markdown (.md) notes generated from your graph nodes.
        </p>
      </div>

      {notes.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            aria-label="Search notes by title, folder or style"
            placeholder="Search by title, folder or style"
            className={fieldClass + ' flex-1'}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            aria-label="Filter notes by folder"
            className={fieldClass + ' sm:max-w-xs'}
            value={currentFolder}
            onChange={(event) => setFolder(event.target.value)}
          >
            <option value="">All folders</option>
            {folders.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
      )}
      {notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-14 text-center">
          <h2 className="text-base font-medium text-slate-800 dark:text-slate-200">
            No created notes yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Open any subject&apos;s Knowledge Graph, click a node, and press{' '}
            <strong className="text-slate-700 dark:text-slate-200">Make Notes</strong>{' '}
            to generate and download a Markdown (.md) note.
          </p>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="py-12 text-center text-slate-600 dark:text-slate-300">
          <p role="status">No notes match these filters.</p>
          <button
            type="button"
            className="mt-3 text-indigo-600 dark:text-indigo-400 underline"
            onClick={() => {
              setQuery('');
              setFolder('');
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectNote(note.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNote(note.id);
                }
              }}
              className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm dark:shadow-none hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all cursor-pointer flex flex-col focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                    .MD
                  </span>
                  {note.style && (
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-600 dark:text-slate-300">
                      {note.style}
                    </span>
                  )}
                </div>
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                  {note.source === 'gemini' ? 'AI Notes' : 'PDF Notes'}
                </span>
              </div>

              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors line-clamp-2">
                {note.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {note.folderName}
                {note.pageRange
                  ? ` • p.${note.pageRange.start}${note.pageRange.end > note.pageRange.start ? `–${note.pageRange.end}` : ''}`
                  : ''}
              </p>

              <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/80 text-[11px]">
                <span className="text-slate-500">
                  {formatShortDate(note.createdAt)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerMarkdownDownload(note.filename, note.markdown);
                    }}
                    className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteNote(note.id);
                    }}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
