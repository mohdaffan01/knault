import { useState } from 'react';
import type { StickyNote, StickyNoteColor } from '@knowledge-vault/shared';
import {
  STICKY_COLOR_ORDER,
  STICKY_NOTE_STYLES,
  formatStickyNoteTime,
} from './stickyNoteStyles';

interface StickyNoteCardProps {
  note: StickyNote;
  onUpdate: (
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ) => Promise<void>;
  onDelete: (noteId: string) => Promise<void>;
}

export function StickyNoteCard({ note, onUpdate, onDelete }: StickyNoteCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');
  const style = STICKY_NOTE_STYLES[note.color] ?? STICKY_NOTE_STYLES.yellow;

  const handleSaveEdit = async () => {
    if (!editDraft.trim()) return;
    await onUpdate(note.id, { content: editDraft.trim() });
    setIsEditing(false);
    setEditDraft('');
  };

  return (
    <div className={`rounded-xl border p-3 space-y-2 shadow-sm ${style.card}`}>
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
                setIsEditing(false);
                setEditDraft('');
              }}
              className="rounded px-2 py-0.5 text-[11px] opacity-75 hover:opacity-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSaveEdit()}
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
              {STICKY_COLOR_ORDER.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => void onUpdate(note.id, { color })}
                  aria-label={`Change note color to ${STICKY_NOTE_STYLES[color].label}`}
                  className={`h-2.5 w-2.5 rounded-full cursor-pointer ${STICKY_NOTE_STYLES[color].swatch} ${
                    note.color === color
                      ? 'ring-1 ring-slate-700 dark:ring-white'
                      : 'opacity-45 hover:opacity-100'
                  }`}
                />
              ))}
              <span className="ml-1.5 text-[10px] opacity-65">
                {formatStickyNoteTime(note.updatedAt)}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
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
}
