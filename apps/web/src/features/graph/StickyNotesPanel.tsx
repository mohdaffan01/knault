import type { StickyNote, StickyNoteColor } from '@knowledge-vault/shared';
import { StickyNoteCard } from './StickyNoteCard';
import { StickyNoteComposer } from './StickyNoteComposer';

interface StickyNotesPanelProps {
  notes: StickyNote[];
  onCreate: (content: string, color: StickyNoteColor) => Promise<void>;
  onUpdate: (
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ) => Promise<void>;
  onDelete: (noteId: string) => Promise<void>;
}

export function StickyNotesPanel({
  notes,
  onCreate,
  onUpdate,
  onDelete,
}: StickyNotesPanelProps) {
  return (
    <div className="space-y-4">
      <StickyNoteComposer onCreate={onCreate} />

      {notes.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
          No sticky notes on this node yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => (
            <StickyNoteCard
              key={note.id}
              note={note}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
