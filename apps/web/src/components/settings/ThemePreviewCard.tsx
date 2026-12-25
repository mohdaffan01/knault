interface ThemePreviewCardProps {
  variant: 'light' | 'dark';
  selected: boolean;
  onSelect: () => void;
}

export function ThemePreviewCard({
  variant,
  selected,
  onSelect,
}: ThemePreviewCardProps) {
  const isLight = variant === 'light';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
        selected
          ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10'
          : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
      }`}
    >
      <div
        className={`h-28 w-full rounded-lg border overflow-hidden flex ${
          isLight
            ? 'border-slate-200 bg-slate-50'
            : 'border-[#363d46] bg-[#1c2129]'
        }`}
      >
        <div
          className={`w-12 border-r p-2 flex flex-col gap-1.5 ${
            isLight
              ? 'border-slate-200 bg-white'
              : 'border-[#363d46] bg-[#212730]'
          }`}
        >
          <div className={`h-2 w-6 rounded ${isLight ? 'bg-indigo-500/60' : 'bg-indigo-400/70'}`} />
          <div className={`h-1.5 w-full rounded ${isLight ? 'bg-slate-200' : 'bg-[#363d46]'}`} />
          <div className={`h-1.5 w-7 rounded ${isLight ? 'bg-slate-200' : 'bg-[#363d46]'}`} />
          <div className={`h-1.5 w-8 rounded ${isLight ? 'bg-slate-200' : 'bg-[#363d46]'}`} />
        </div>
        <div className="flex-1 p-2.5 flex flex-col gap-2">
          <div className={`h-2.5 w-20 rounded ${isLight ? 'bg-slate-300' : 'bg-[#464e58]'}`} />
          <div
            className={`h-5 w-full rounded border ${
              isLight ? 'border-slate-200 bg-white' : 'border-[#363d46] bg-[#212730]'
            }`}
          />
          <div
            className={`h-5 w-4/5 rounded border ${
              isLight ? 'border-slate-200 bg-white' : 'border-[#363d46] bg-[#212730]'
            }`}
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-medium text-slate-900 dark:text-white">
            {isLight ? 'Light' : 'Dark'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isLight ? 'Soft off-white surface' : 'Easy on the eyes'}
          </div>
        </div>
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
            selected
              ? 'border-indigo-500 bg-indigo-500 text-white'
              : 'border-slate-300 dark:border-slate-600'
          }`}
        >
          {selected && (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </span>
      </div>
    </button>
  );
}
