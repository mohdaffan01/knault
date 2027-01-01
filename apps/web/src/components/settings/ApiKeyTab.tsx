import type { FormEvent } from 'react';
import type { AiProvider, ApiKeyStatus } from '../../lib/api';

interface ApiKeyTabProps {
  selectedProvider: AiProvider;
  apiKeyInput: string;
  ollamaUrlInput?: string;
  ollamaModelInput?: string;
  showKey: boolean;
  status: ApiKeyStatus | null;
  providerStatus?: ApiKeyStatus['groq'];
  providerLabel: string;
  isLoadingStatus: boolean;
  isSaving: boolean;
  feedback: { type: 'success' | 'error'; message: string } | null;
  onSelectProvider: (provider: AiProvider) => void;
  onApiKeyInputChange: (value: string) => void;
  onOllamaUrlChange?: (value: string) => void;
  onOllamaModelChange?: (value: string) => void;
  onToggleShowKey: () => void;
  onSaveKey: (e: FormEvent) => void;
  onClearKey: () => void;
}

export function ApiKeyTab({
  selectedProvider,
  apiKeyInput,
  ollamaUrlInput = 'http://127.0.0.1:11434',
  ollamaModelInput = 'llama3.2',
  showKey,
  status,
  providerStatus,
  providerLabel,
  isLoadingStatus,
  isSaving,
  feedback,
  onSelectProvider,
  onApiKeyInputChange,
  onOllamaUrlChange,
  onOllamaModelChange,
  onToggleShowKey,
  onSaveKey,
  onClearKey,
}: ApiKeyTabProps) {
  const isOllama = selectedProvider === 'ollama';

  const statusBadgeClass = providerStatus?.quotaExceeded
    ? 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
    : providerStatus?.hasKey
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';

  const statusDescription = isLoadingStatus
    ? 'Checking...'
    : isOllama
      ? providerStatus?.source === 'user'
        ? `Using ${providerStatus.baseUrl || providerStatus.maskedKey} • ${providerStatus.model}`
        : providerStatus?.source === 'env'
          ? `Using server .env URL (${providerStatus.baseUrl || providerStatus.maskedKey}) • ${providerStatus.model}`
          : 'No local Ollama server URL configured'
      : providerStatus?.source === 'user'
        ? `Custom key saved (${providerStatus.maskedKey}) • ${providerStatus.model}`
        : providerStatus?.source === 'env'
          ? `Using server .env key (${providerStatus.maskedKey}) • ${providerStatus.model}`
          : `No ${providerLabel} API key configured`;

  const statusBadgeText = providerStatus?.quotaExceeded
    ? 'Quota Full'
    : providerStatus?.hasKey
      ? status?.provider === selectedProvider
        ? 'Active'
        : 'Saved'
      : 'Missing';

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          API Key
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Use your own free Groq (<code className="font-mono">gsk_...</code>),
          Google Gemini API key, or a local Ollama server for AI knowledge
          graphs and Markdown note generation.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-1">
        {(['groq', 'gemini', 'ollama'] as const).map((prov) => {
          const isSelected = selectedProvider === prov;
          const isActiveProv = status?.provider === prov && status?.hasKey;
          return (
            <button
              key={prov}
              type="button"
              onClick={() => onSelectProvider(prov)}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>
                {prov === 'groq'
                  ? 'Groq (Free & Fast)'
                  : prov === 'ollama'
                    ? 'Ollama (Local)'
                    : 'Gemini'}
              </span>
              {isActiveProv && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Currently active" />
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {providerLabel} Status
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {statusDescription}
          </div>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadgeClass}`}>
          {statusBadgeText}
        </span>
      </div>

      {providerStatus?.quotaExceeded && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          <span className="font-semibold">Quota / Rate limit reached:</span> Switch
          to the other provider or add a new API key.
          {providerStatus.quotaMessage && (
            <div className="mt-1 text-[11px] opacity-85 break-words">
              {providerStatus.quotaMessage}
            </div>
          )}
        </div>
      )}

      <form onSubmit={onSaveKey} className="space-y-3">
        {isOllama ? (
          <>
            <label htmlFor="ollama-base-url-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Ollama Base URL
            </label>
            <input
              id="ollama-base-url-input"
              type="url"
              value={ollamaUrlInput}
              onChange={(e) => onOllamaUrlChange?.(e.target.value)}
              placeholder="http://127.0.0.1:11434"
              autoComplete="off"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none transition-colors"
            />
            <label htmlFor="ollama-model-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Ollama Model
            </label>
            <input
              id="ollama-model-input"
              type="text"
              value={ollamaModelInput}
              onChange={(e) => onOllamaModelChange?.(e.target.value)}
              placeholder="llama3.2"
              autoComplete="off"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none transition-colors"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Runs locally with no API key required. Start Ollama with{' '}
              <code className="font-mono">ollama serve</code> and pull a model such as{' '}
              <code className="font-mono">ollama pull llama3.2</code>.
            </p>
          </>
        ) : (
          <>
            <label htmlFor="ai-api-key-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {providerLabel} API Key
            </label>
            <div className="relative">
              <input
                id="ai-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => onApiKeyInputChange(e.target.value)}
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
                onClick={onToggleShowKey}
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
          </>
        )}

        {feedback && (
          <p className={`text-xs ${feedback.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {feedback.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSaving ? 'Saving...' : isOllama ? 'Save Ollama Config' : 'Save API Key'}
          </button>
          <button
            type="button"
            onClick={onClearKey}
            disabled={isSaving || !providerStatus?.hasKey}
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isOllama ? 'Remove Ollama Config' : 'Remove API Key'}
          </button>
        </div>
      </form>
    </div>
  );
}
