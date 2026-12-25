import { APP_SHORTCUTS } from '../../lib/shortcuts';

export function ShortcutsTab() {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Shortcuts
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Keyboard shortcuts for navigating sidebars and common actions.
        </p>
      </div>

      {(['Sidebars', 'General'] as const).map((category) => (
        <div key={category} className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {category}
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/35">
            {APP_SHORTCUTS.filter((s) => s.category === category).map((shortcut) => (
              <div
                key={shortcut.id}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {shortcut.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {shortcut.description}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {shortcut.keys.map((key) => (
                    <kbd
                      key={key}
                      className="inline-flex min-w-[24px] items-center justify-center rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 shadow-xs"
                    >
                      {key}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
