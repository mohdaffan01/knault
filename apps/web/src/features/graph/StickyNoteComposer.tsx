import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { StickyNoteColor } from '@knowledge-vault/shared';
import { STICKY_COLOR_ORDER, STICKY_NOTE_STYLES } from './stickyNoteStyles';

interface StickyNoteComposerProps {
  onCreate: (content: string, color: StickyNoteColor) => Promise<void>;
}

export function StickyNoteComposer({ onCreate }: StickyNoteComposerProps) {
  const [draft, setDraft] = useState('');
  const [draftColor, setDraftColor] = useState<StickyNoteColor>('yellow');
  const [isSaving, setIsSaving] = useState(false);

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

  return (
    <div
      className={`rounded-xl border p-3 space-y-2.5 transition-colors ${STICKY_NOTE_STYLES[draftColor].card}`}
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
          {STICKY_COLOR_ORDER.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setDraftColor(color)}
              title={STICKY_NOTE_STYLES[color].label}
              aria-label={`${STICKY_NOTE_STYLES[color].label} sticky note`}
              className={`h-4 w-4 rounded-full transition-transform cursor-pointer ${STICKY_NOTE_STYLES[color].swatch} ${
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
  );
}
