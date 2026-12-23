import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchApiKeyStatus,
  saveAiApiKey,
  type AiProvider,
  type ApiKeyStatus,
} from '../lib/api';
import { APP_SHORTCUTS } from '../lib/shortcuts';

type SettingsTab = 'appearance' | 'api' | 'shortcuts';

interface SettingsModalProps {
  isOpen: boolean;
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  onQuotaStatusChange?: (exceeded: boolean) => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  theme,
  onSetTheme,
  onQuotaStatusChange,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [selectedProvider, setSelectedProvider] = useState<AiProvider>('groq');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState<ApiKeyStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsLoadingStatus(true);
    setFeedback(null);
    fetchApiKeyStatus()
      .then((res) => {
        if (!cancelled) {
          setStatus(res);
          setSelectedProvider(res.provider || 'groq');
          onQuotaStatusChange?.(Boolean(res.quotaExceeded));
        }
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingStatus(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const providerStatus =
    selectedProvider === 'groq' ? status?.groq : status?.gemini;
  const providerLabel = selectedProvider === 'groq' ? 'Groq' : 'Gemini';

  const handleSaveKey = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      setFeedback({
        type: 'error',
        message: `Please enter a valid ${providerLabel} API key.`,
      });
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    try {
      const updated = await saveAiApiKey({
        provider: selectedProvider,
        apiKey: trimmed,
        action: 'save',
      });
      setStatus(updated);
      onQuotaStatusChange?.(Boolean(updated.quotaExceeded));
      setApiKeyInput('');
      setFeedback({
        type: 'success',
        message: `${providerLabel} API key saved and activated.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save API key.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectProvider = async (next: AiProvider) => {
    setSelectedProvider(next);
    setApiKeyInput('');
    setFeedback(null);
    const nextStatus = next === 'groq' ? status?.groq : status?.gemini;
    if (nextStatus?.hasKey && status?.provider !== next) {
      try {
        const updated = await saveAiApiKey({ provider: next, action: 'select' });
        setStatus(updated);
        onQuotaStatusChange?.(Boolean(updated.quotaExceeded));
        setFeedback({
          type: 'success',
          message: `Switched active AI provider to ${next === 'groq' ? 'Groq' : 'Gemini'}.`,
        });
      } catch {
        // ignore switch error
      }
    }
  };

  const handleClearKey = async () => {
    if (providerStatus?.source === 'env') {
      setFeedback({
        type: 'error',
        message: `This key is loaded from server apps/api/.env. Clear ${selectedProvider === 'groq' ? 'GROQ_API_KEY' : 'GEMINI_API_KEY'} there to remove it.`,
      });
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    try {
      const updated = await saveAiApiKey({
        provider: selectedProvider,
        action: 'remove',
      });
      setStatus(updated);
      onQuotaStatusChange?.(Boolean(updated.quotaExceeded));
      setApiKeyInput('');
      const nextStatus =
        selectedProvider === 'groq' ? updated.groq : updated.gemini;
      setFeedback({
        type: 'success',
        message:
          nextStatus.source === 'env'
            ? `Custom ${providerLabel} key removed. Reverted to server .env key.`
            : `${providerLabel} API key removed.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to remove API key.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl h-[520px] max-h-[85vh] rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <h2
            id="settings-modal-title"
            className="text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <svg
              className="h-4.5 w-4.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body: Sidebar + Main Section */}
        <div className="flex flex-1 min-h-0">
          {/* Left Settings Sidebar */}
          <aside className="w-48 sm:w-52 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/35 p-3 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('appearance')}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left cursor-pointer ${
                activeTab === 'appearance'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-950 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3a9 9 0 000 18 2 2 0 002-2v-1a1.5 1.5 0 011.5-1.5H17a4 4 0 004-4c0-5-4-9.5-9-9.5z"
                />
                <circle cx="8.5" cy="10.5" r="1" fill="currentColor" />
                <circle cx="12" cy="8" r="1" fill="currentColor" />
                <circle cx="15.5" cy="10.5" r="1" fill="currentColor" />
              </svg>
              <span>Appearance</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('api')}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left cursor-pointer ${
                activeTab === 'api'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-950 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
                />
              </svg>
              <span>API Key</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('shortcuts')}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left cursor-pointer ${
                activeTab === 'shortcuts'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-950 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"
                />
              </svg>
              <span>Shortcuts</span>
            </button>
          </aside>

          {/* Right Main Content */}
          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {activeTab === 'appearance' ? (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Appearance
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Choose the theme for knault.
                  </p>
                </div>

                {/* Two Theme Cards: Light & Dark */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Light Theme Card */}
                  <button
                    type="button"
                    onClick={() => onSetTheme('light')}
                    className={`group rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                      theme === 'light'
                        ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="h-28 w-full rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex">
                      <div className="w-12 border-r border-slate-200 bg-white p-2 flex flex-col gap-1.5">
                        <div className="h-2 w-6 rounded bg-indigo-500/60" />
                        <div className="h-1.5 w-full rounded bg-slate-200" />
                        <div className="h-1.5 w-7 rounded bg-slate-200" />
                        <div className="h-1.5 w-8 rounded bg-slate-200" />
                      </div>
                      <div className="flex-1 p-2.5 flex flex-col gap-2">
                        <div className="h-2.5 w-20 rounded bg-slate-300" />
                        <div className="h-5 w-full rounded border border-slate-200 bg-white" />
                        <div className="h-5 w-4/5 rounded border border-slate-200 bg-white" />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          Light
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Soft off-white surface
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          theme === 'light'
                            ? 'border-indigo-500 bg-indigo-500 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {theme === 'light' && (
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Dark Theme Card */}
                  <button
                    type="button"
                    onClick={() => onSetTheme('dark')}
                    className={`group rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="h-28 w-full rounded-lg border border-[#363d46] bg-[#1c2129] overflow-hidden flex">
                      <div className="w-12 border-r border-[#363d46] bg-[#212730] p-2 flex flex-col gap-1.5">
                        <div className="h-2 w-6 rounded bg-indigo-400/70" />
                        <div className="h-1.5 w-full rounded bg-[#363d46]" />
                        <div className="h-1.5 w-7 rounded bg-[#363d46]" />
                        <div className="h-1.5 w-8 rounded bg-[#363d46]" />
                      </div>
                      <div className="flex-1 p-2.5 flex flex-col gap-2">
                        <div className="h-2.5 w-20 rounded bg-[#464e58]" />
                        <div className="h-5 w-full rounded border border-[#363d46] bg-[#212730]" />
                        <div className="h-5 w-4/5 rounded border border-[#363d46] bg-[#212730]" />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          Dark
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Easy on the eyes
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          theme === 'dark'
                            ? 'border-indigo-500 bg-indigo-500 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {theme === 'dark' && (
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            ) : activeTab === 'shortcuts' ? (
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
                      {APP_SHORTCUTS.filter((s) => s.category === category).map(
                        (shortcut) => (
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
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    API Key
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Use your own free Groq (`gsk_...`) or Google Gemini API key for
                    AI knowledge graphs and Markdown note generation.
                  </p>
                </div>

                {/* Provider Selector: Groq | Gemini */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-1">
                  {(['groq', 'gemini'] as const).map((prov) => {
                    const isSelected = selectedProvider === prov;
                    const isActiveProv = status?.provider === prov && status?.hasKey;
                    return (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => handleSelectProvider(prov)}
                        className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <span>{prov === 'groq' ? 'Groq (Free & Fast)' : 'Gemini'}</span>
                        {isActiveProv && (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                            title="Currently active"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Current Status */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {providerLabel} Status
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {isLoadingStatus
                        ? 'Checking...'
                        : providerStatus?.source === 'user'
                          ? `Custom key saved (${providerStatus.maskedKey}) • ${providerStatus.model}`
                          : providerStatus?.source === 'env'
                            ? `Using server .env key (${providerStatus.maskedKey}) • ${providerStatus.model}`
                            : `No ${providerLabel} API key configured`}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      providerStatus?.quotaExceeded
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : providerStatus?.hasKey
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {providerStatus?.quotaExceeded
                      ? 'Quota Full'
                      : providerStatus?.hasKey
                        ? status?.provider === selectedProvider
                          ? 'Active'
                          : 'Saved'
                        : 'Missing'}
                  </span>
                </div>

                {providerStatus?.quotaExceeded && (
                  <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                    <span className="font-semibold">Quota / Rate limit reached:</span>{' '}
                    Switch to the other provider or add a new API key.
                    {providerStatus.quotaMessage && (
                      <div className="mt-1 text-[11px] opacity-85 break-words">
                        {providerStatus.quotaMessage}
                      </div>
                    )}
                  </div>
                )}

                {/* API Key Form */}
                <form onSubmit={handleSaveKey} className="space-y-3">
                  <label
                    htmlFor="ai-api-key-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {providerLabel} API Key
                  </label>
                  <div className="relative">
                    <input
                      id="ai-api-key-input"
                      type={showKey ? 'text' : 'password'}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={
                        selectedProvider === 'groq'
                          ? 'Paste your Groq API key (gsk_...)'
                          : 'Paste your Gemini API key (AIza...)'
                      }
                      autoComplete="off"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 pl-4 pr-11 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showKey ? (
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

                  {feedback && (
                    <p
                      className={`text-xs ${
                        feedback.type === 'success'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {feedback.message}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {isSaving ? 'Saving...' : 'Save API Key'}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearKey}
                      disabled={isSaving || !providerStatus?.hasKey}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Remove API Key
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
