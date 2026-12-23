import { useState, type FormEvent } from 'react';
import { Logo } from '../../components/Logo';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onBackToLanding: () => void;
  onLogin: (email: string) => void;
  onSignup: (name: string, email: string) => void;
  onGoogleAuth: () => void;
}

export function AuthPage({
  mode,
  onSwitchMode,
  onBackToLanding,
  onLogin,
  onSignup,
  onGoogleAuth,
}: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    if (isSignup) {
      onSignup(name, trimmedEmail);
    } else {
      onLogin(trimmedEmail);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-[360px]">
          {/* Centered Brand Header */}
          <button
            type="button"
            onClick={onBackToLanding}
            className="mx-auto mb-8 flex items-center justify-center gap-2.5 hover:opacity-85 transition-opacity cursor-pointer"
          >
            <Logo size={36} />
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              knault
            </span>
          </button>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isSignup && (
              <div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  autoComplete="name"
                  className="w-full rounded-full border border-slate-300 dark:border-slate-700/90 bg-white dark:bg-slate-900/60 px-5 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none transition-colors"
                />
              </div>
            )}

            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                className="w-full rounded-full border border-slate-300 dark:border-slate-700/90 bg-white dark:bg-slate-900/60 px-5 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none transition-colors"
              />
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                className="w-full rounded-full border border-slate-300 dark:border-slate-700/90 bg-white dark:bg-slate-900/60 pl-5 pr-11 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.584 10.587a2 2 0 002.828 2.826M9.363 5.365A9.466 9.466 0 0112 5c4.478 0 8.268 2.943 9.543 7a9.97 9.97 0 01-1.563 3.029m-5.858.908a3 3 0 01-4.243-4.243" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>

            {error && (
              <p className="px-2 text-xs text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
            {infoMessage && (
              <p className="px-2 text-xs text-indigo-600 dark:text-indigo-400">
                {infoMessage}
              </p>
            )}

            <p className="px-1 pt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              By signing up or logging in, you consent to knault&apos;s{' '}
              <span className="underline">Terms of Use</span> and{' '}
              <span className="underline">Privacy Policy</span>.
            </p>

            <div className="flex items-center justify-between px-1 pt-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() =>
                  setInfoMessage('Password reset will be available once backend auth is connected.')
                }
                className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfoMessage(null);
                  onSwitchMode(isSignup ? 'login' : 'signup');
                }}
                className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {isSignup ? 'Log in' : 'Sign up'}
              </button>
            </div>

            <button
              type="submit"
              className="mt-2 w-full rounded-full bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              {isSignup ? 'Sign up' : 'Log in'}
            </button>
          </form>

          {/* Google Sign-In */}
          <div className="mt-5 flex items-center justify-center">
            <button
              type="button"
              onClick={onGoogleAuth}
              className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 transition-colors cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>
          </div>
        </div>
      </div>

      <footer className="py-5 text-center text-[11px] text-slate-500 dark:text-slate-500">
        <button
          type="button"
          onClick={onBackToLanding}
          className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
        >
          Back to home
        </button>
        <span className="mx-2">•</span>
        <span>knault</span>
      </footer>
    </div>
  );
}
