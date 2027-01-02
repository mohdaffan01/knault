import { Logo } from './Logo';

export type ThemeMode = 'light' | 'dark' | 'midnight-violet' | 'lavender-light';

interface NavbarProps {
  sidebarCollapsed?: boolean;
  onShowSidebar?: () => void;
  currentFolderName?: string | null;
}

export function Navbar({
  sidebarCollapsed = false,
  onShowSidebar,
  currentFolderName,
}: NavbarProps) {
  const desktop =
    typeof window !== 'undefined'
      ? (
          window as {
            knaultDesktop?: { isDesktop?: boolean; platform?: string };
          }
        ).knaultDesktop
      : undefined;
  const isDesktop = Boolean(desktop?.isDesktop);
  const isWinDesktop =
    isDesktop && (desktop?.platform === 'win32' || !desktop?.platform);
  const isMacDesktop = isDesktop && desktop?.platform === 'darwin';

  return (
    <header
      className={`h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors ${
        sidebarCollapsed ? (isMacDesktop ? 'pl-20' : 'pl-3') : 'pl-6 md:pl-8'
      } ${isWinDesktop ? 'pr-36' : 'pr-6 md:pr-8'}`}
    >
      {sidebarCollapsed && onShowSidebar && (
        <button
          type="button"
          onClick={onShowSidebar}
          title="Show sidebar (Ctrl+L)"
          aria-label="Show sidebar"
          className="app-no-drag shrink-0 rounded-xl shadow-sm hover:scale-105 transition-transform cursor-pointer flex items-center justify-center"
        >
          <Logo size={36} className="pointer-events-none" />
        </button>
      )}

      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 min-w-0 shrink-0">
        <span className="font-medium text-slate-900 dark:text-slate-200">
          Knowledge Vault
        </span>
        {currentFolderName && (
          <>
            <span>/</span>
            <span className="truncate text-indigo-600 dark:text-indigo-400 font-medium">
              {currentFolderName}
            </span>
          </>
        )}
      </div>

      {/* Only empty middle area drags the Electron window — never overlaps top-left controls */}
      <div className={`flex-1 h-full ${isDesktop ? 'app-drag' : ''}`} />
    </header>
  );
}
