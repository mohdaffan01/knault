import { Logo } from '../../components/Logo';

interface LandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGoToLogin: () => void;
  onGoToSignup: () => void;
}

export function LandingPage({
  theme,
  onToggleTheme,
  onGoToLogin,
  onGoToSignup,
}: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Simple Top Navbar */}
      <header className="w-full border-b border-slate-200/80 dark:border-slate-800/80 px-6 md:px-10 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo size={32} />
          <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            knault
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <svg className="h-3.5 w-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364 6.364l-1.414-1.414M7.05 7.05L5.636 5.636m12.728 0l-1.414 1.414M7.05 16.95l-1.414 1.414M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            )}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={onGoToLogin}
            className="rounded-full border border-slate-300 dark:border-slate-700 px-4 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={onGoToSignup}
            className="rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            Sign up
          </button>
        </div>
      </header>

      {/* Center Hero with Animated Logo */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="relative mb-8 flex items-center justify-center">
          <div className="animate-knault-ring absolute h-28 w-28 rounded-3xl bg-indigo-500/20 blur-xl" />
          <div className="animate-knault-breathe relative rounded-2xl shadow-2xl">
            <Logo size={84} />
          </div>
        </div>

        <h1 className="max-w-xl text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          Turn your documents into interactive knowledge graphs
        </h1>
        <p className="mt-4 max-w-lg text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Upload PDFs, Markdown, Word, or Slides. Explore structured topics,
          sticky notes, and AI-generated study notes in one vault.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToSignup}
            className="rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition-colors shadow-sm cursor-pointer"
          >
            Get started
          </button>
          <button
            type="button"
            onClick={onGoToLogin}
            className="rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Log in
          </button>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="py-5 text-center text-xs text-slate-500 dark:text-slate-500">
        knault • Document-Only Knowledge Vault
      </footer>
    </div>
  );
}
