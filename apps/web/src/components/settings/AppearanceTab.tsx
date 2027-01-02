import type { ThemeMode } from '../Navbar';
import { ThemePreviewCard } from './ThemePreviewCard';

interface AppearanceTabProps {
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
}

export function AppearanceTab({ theme, onSetTheme }: AppearanceTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Appearance
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Choose the theme for knault.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <ThemePreviewCard
          variant="light"
          selected={theme === 'light'}
          onSelect={() => onSetTheme('light')}
        />
        <ThemePreviewCard
          variant="dark"
          selected={theme === 'dark'}
          onSelect={() => onSetTheme('dark')}
        />
        <ThemePreviewCard
          variant="midnight-violet"
          selected={theme === 'midnight-violet'}
          onSelect={() => onSetTheme('midnight-violet')}
        />
        <ThemePreviewCard
          variant="lavender-light"
          selected={theme === 'lavender-light'}
          onSelect={() => onSetTheme('lavender-light')}
        />
      </div>
    </div>
  );
}
