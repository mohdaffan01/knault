import type { ThemeMode } from '../Navbar';

interface ThemePreviewCardProps {
  variant: ThemeMode;
  selected: boolean;
  onSelect: () => void;
}

const PREVIEW_CONFIG: Record<
  ThemeMode,
  {
    label: string;
    subtitle: string;
    frame: string;
    sidebar: string;
    accent: string;
    line: string;
    heading: string;
    card: string;
  }
> = {
  light: {
    label: 'Light',
    subtitle: 'Soft off-white surface',
    // Literal Light hex values: theme presets remap the slate tokens
    frame: 'border-[#dad7cd] bg-[#f2f1ec]',
    sidebar: 'border-[#dad7cd] bg-[#faf9f6]',
    accent: 'bg-[#363d46]/60',
    line: 'bg-[#dad7cd]',
    heading: 'bg-[#c7c3b7]',
    card: 'border-[#dad7cd] bg-[#faf9f6]',
  },
  dark: {
    label: 'Dark',
    subtitle: 'Easy on the eyes',
    frame: 'border-[#363d46] bg-[#1c2129]',
    sidebar: 'border-[#363d46] bg-[#212730]',
    accent: 'bg-indigo-400/70',
    line: 'bg-[#363d46]',
    heading: 'bg-[#464e58]',
    card: 'border-[#363d46] bg-[#212730]',
  },
  'midnight-violet': {
    label: 'Midnight Violet',
    subtitle: 'Deep violet dark surface',
    frame: 'border-[#39383F] bg-[#15121A]',
    sidebar: 'border-[#39383F] bg-[#1C191F]',
    accent: 'bg-[#B578FF]',
    line: 'bg-[#39383F]',
    heading: 'bg-[#CECDD4]/70',
    card: 'border-[#39383F] bg-[#222128]',
  },
  'lavender-light': {
    label: 'Lavender Light',
    subtitle: 'Soft violet light surface',
    frame: 'border-[#ECEBF4] bg-[#F6F4FC]',
    sidebar: 'border-[#ECEBF4] bg-[#F6F5FA]',
    accent: 'bg-[#B578FF]',
    line: 'bg-[#ECEBF4]',
    heading: 'bg-[#48474C]/40',
    card: 'border-[#ECEBF4] bg-[#F6F5FA]',
  },
};

export function ThemePreviewCard({
  variant,
  selected,
  onSelect,
}: ThemePreviewCardProps) {
  const config = PREVIEW_CONFIG[variant];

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
        className={`h-28 w-full rounded-lg border overflow-hidden flex ${config.frame}`}
      >
        <div
          className={`w-12 border-r p-2 flex flex-col gap-1.5 ${config.sidebar}`}
        >
          <div className={`h-2 w-6 rounded ${config.accent}`} />
          <div className={`h-1.5 w-full rounded ${config.line}`} />
          <div className={`h-1.5 w-7 rounded ${config.line}`} />
          <div className={`h-1.5 w-8 rounded ${config.line}`} />
        </div>
        <div className="flex-1 p-2.5 flex flex-col gap-2">
          <div className={`h-2.5 w-20 rounded ${config.heading}`} />
          <div className={`h-5 w-full rounded border ${config.card}`} />
          <div className={`h-5 w-4/5 rounded border ${config.card}`} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-medium text-slate-900 dark:text-white">
            {config.label}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {config.subtitle}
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
