import { useEffect, useState } from 'react';
import type { NoteStyle } from '@knowledge-vault/shared';

interface MakeNotesModalProps {
  isOpen: boolean;
  nodeLabel: string;
  isGenerating: boolean;
  onClose: () => void;
  onConfirm: (options: { style: NoteStyle; customPrompt: string }) => void;
}

const STYLE_OPTIONS: Array<{
  value: NoteStyle;
  title: string;
  desc: string;
}> = [
  {
    value: 'short',
    title: 'Short',
    desc: 'Quick bullets',
  },
  {
    value: 'medium',
    title: 'Medium',
    desc: 'Balanced notes',
  },
  {
    value: 'detailed',
    title: 'Detailed',
    desc: 'Full breakdown',
  },
  {
    value: 'direct',
    title: 'Direct',
    desc: 'No AI · Instant',
  },
];

export function MakeNotesModal({
  isOpen,
  nodeLabel,
  isGenerating,
  onClose,
  onConfirm,
}: MakeNotesModalProps) {
  const [style, setStyle] = useState<NoteStyle>('medium');
  const [customPrompt, setCustomPrompt] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGenerating) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isGenerating, onClose]);

  useEffect(() => {
    if (isOpen) {
      setStyle('medium');
      setCustomPrompt('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/65 backdrop-blur-sm p-4"
      onClick={() => {
        if (!isGenerating) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="make-notes-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="make-notes-title"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Make Notes
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              Topic: {nodeLabel}
            </p>
          </div>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white disabled:opacity-40 cursor-pointer"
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
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              1. Choose Notes Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STYLE_OPTIONS.map((opt) => {
                const selected = style === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStyle(opt.value)}
                    className={`rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-950 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-tight">{opt.title}</div>
                    <p className="mt-0.5 text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {style === 'direct' ? (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
              Generates clean Markdown directly from your document — zero AI calls, instant &amp; offline.
            </div>
          ) : (
            <div>
              <label
                htmlFor="make-notes-prompt"
                className="block text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
              >
                2. Custom Prompt (Optional)
              </label>
              <textarea
                id="make-notes-prompt"
                rows={3}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="e.g., Explain in simple Hinglish, compare types in a table, highlight SQL queries..."
                className="w-full resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                AI will still stay strictly grounded in your uploaded PDF content.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-6 py-4">
          <button
            type="button"
            disabled={isGenerating}
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isGenerating}
            onClick={() =>
              onConfirm({ style, customPrompt: customPrompt.trim() })
            }
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? 'Generating…' : 'Generate & Download .md'}
          </button>
        </div>
      </div>
    </div>
  );
}
