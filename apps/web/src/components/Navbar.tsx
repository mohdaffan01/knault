export type ThemeMode = 'light' | 'dark';

interface NavbarProps {
  sidebarCollapsed?: boolean;
  currentFolderName?: string | null;
}

export function Navbar({
  sidebarCollapsed = false,
  currentFolderName,
}: NavbarProps) {
  const isDesktop =
    typeof window !== 'undefined' &&
    Boolean(
      (window as { knaultDesktop?: { isDesktop?: boolean } }).knaultDesktop
        ?.isDesktop,
    );

  return (
    <header
      className={`h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between transition-colors ${
        sidebarCollapsed ? 'pl-16 md:pl-[72px]' : 'pl-6 md:pl-8'
      } ${isDesktop ? 'app-drag pr-36' : 'pr-6 md:pr-8'}`}
    >
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 min-w-0">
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
    </header>
  );
}
