import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { StickyNote, StickyNoteColor } from '@knowledge-vault/shared';

const COLOR_STYLES: Record<
  StickyNoteColor,
  { card: string; swatch: string; label: string }
> = {
  yellow: {
    card: 'bg-amber-100/95 dark:bg-amber-300/15 border-amber-300/80 dark:border-amber-400/35 text-amber-950 dark:text-amber-100',
    swatch: 'bg-amber-400',
    label: 'Yellow',
  },
  green: {
    card: 'bg-emerald-100/90 dark:bg-emerald-400/15 border-emerald-300/80 dark:border-emerald-400/35 text-emerald-950 dark:text-emerald-100',
    swatch: 'bg-emerald-400',
    label: 'Green',
  },
  blue: {
    card: 'bg-sky-100/90 dark:bg-sky-400/15 border-sky-300/80 dark:border-sky-400/35 text-sky-950 dark:text-sky-100',
    swatch: 'bg-sky-400',
    label: 'Blue',
  },
  pink: {
    card: 'bg-pink-100/90 dark:bg-pink-400/15 border-pink-300/80 dark:border-pink-400/35 text-pink-950 dark:text-pink-100',
    swatch: 'bg-pink-400',
    label: 'Pink',
  },
  purple: {
    card: 'bg-purple-100/90 dark:bg-purple-400/15 border-purple-300/80 dark:border-purple-400/35 text-purple-950 dark:text-purple-100',
    swatch: 'bg-purple-400',
    label: 'Purple',
  },
};

const COLOR_ORDER: StickyNoteColor[] = ['yellow', 'green', 'blue', 'pink', 'purple'];

interface StickyNotesPanelProps {
  notes: StickyNote[];
  onCreate: (content: string, color: StickyNoteColor) => Promise<void>;
  onUpdate: (
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ) => Promise<void>;
  onDelete: (noteId: string) => Promise<void>;
}

function formatNoteTime(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

export function StickyNotesPanel({
  notes,
  onCreate,
  onUpdate,
  onDelete,
}: StickyNotesPanelProps) {
  const [draft, setDraft] = useState('');
  const [draftColor, setDraftColor] = useState<StickyNoteColor>('yellow');
  const [isSaving, setIsSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const handleAdd = async () => {
    if (!draft.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await onCreate(draft.trim(), draftColor);
      setDraft('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDraftKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleAdd();
    }
  };

  const handleSaveEdit = async (noteId: string) => {
    if (!editDraft.trim()) return;
    await onUpdate(noteId, { content: editDraft.trim() });
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <div className="space-y-4">
      {/* New Sticky Note Composer */}
      <div
        className={`rounded-xl border p-3 space-y-2.5 transition-colors ${COLOR_STYLES[draftColor].card}`}
      >
        <textarea
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleDraftKeyDown}
          placeholder="Write a sticky note for this node... (Ctrl+Enter to save)"
          className="w-full resize-none bg-transparent text-xs leading-relaxed placeholder:text-slate-500/75 dark:placeholder:text-slate-400/70 focus:outline-none"
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {COLOR_ORDER.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setDraftColor(color)}
                title={COLOR_STYLES[color].label}
                aria-label={`${COLOR_STYLES[color].label} sticky note`}
                className={`h-4 w-4 rounded-full transition-transform cursor-pointer ${COLOR_STYLES[color].swatch} ${
                  draftColor === color
                    ? 'ring-2 ring-offset-1 ring-slate-700 dark:ring-white ring-offset-transparent scale-110'
                    : 'opacity-70 hover:opacity-100'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleAdd()}
            disabled={!draft.trim() || isSaving}
            className="rounded-lg bg-slate-900 dark:bg-white px-3 py-1 text-[11px] font-semibold text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
          >
            {isSaving ? 'Saving…' : '+ Add Note'}
          </button>
        </div>
      </div>

      {/* Saved Sticky Notes List */}
      {notes.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
          No sticky notes on this node yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => {
            const style = COLOR_STYLES[note.color] ?? COLOR_STYLES.yellow;
            const isEditing = editingId === note.id;

            return (
              <div
                key={note.id}
                className={`rounded-xl border p-3 space-y-2 shadow-sm ${style.card}`}
              >
                {isEditing ? (
                  <>
                    <textarea
                      rows={3}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      autoFocus
                      className="w-full resize-none bg-transparent text-xs leading-relaxed focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft('');
                        }}
                        className="rounded px-2 py-0.5 text-[11px] opacity-75 hover:opacity-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(note.id)}
                        disabled={!editDraft.trim()}
                        className="rounded bg-slate-900 dark:bg-white px-2.5 py-0.5 text-[11px] font-medium text-white dark:text-slate-900 disabled:opacity-40 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs leading-relaxed whitespace-pre-wrap break-words">
                      {note.content}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1">
                        {COLOR_ORDER.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => void onUpdate(note.id, { color })}
                            aria-label={`Change note color to ${COLOR_STYLES[color].label}`}
                            className={`h-2.5 w-2.5 rounded-full cursor-pointer ${COLOR_STYLES[color].swatch} ${
                              note.color === color
                                ? 'ring-1 ring-slate-700 dark:ring-white'
                                : 'opacity-45 hover:opacity-100'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 text-[10px] opacity-65">
                          {formatNoteTime(note.updatedAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(note.id);
                            setEditDraft(note.content);
                          }}
                          className="opacity-75 hover:opacity-100 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDelete(note.id)}
                          className="opacity-75 hover:opacity-100 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
