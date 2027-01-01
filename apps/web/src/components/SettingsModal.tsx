import { useEffect, useState } from 'react';
import { ApiKeyTab } from './settings/ApiKeyTab';
import { AppearanceTab } from './settings/AppearanceTab';
import { ShortcutsTab } from './settings/ShortcutsTab';
import { useApiKeySettings } from './settings/useApiKeySettings';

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
  const apiKey = useApiKeySettings(isOpen, onQuotaStatusChange);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tabBtnClass = (tab: SettingsTab) =>
    `w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors text-left cursor-pointer ${
      activeTab === tab
        ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-950 dark:text-white'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
    }`;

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
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <h2 id="settings-modal-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          <aside className="w-48 sm:w-52 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/35 p-3 flex flex-col gap-1">
            <button type="button" onClick={() => setActiveTab('appearance')} className={tabBtnClass('appearance')}>
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3a9 9 0 000 18 2 2 0 002-2v-1a1.5 1.5 0 011.5-1.5H17a4 4 0 004-4c0-5-4-9.5-9-9.5z" />
                <circle cx="8.5" cy="10.5" r="1" fill="currentColor" />
                <circle cx="12" cy="8" r="1" fill="currentColor" />
                <circle cx="15.5" cy="10.5" r="1" fill="currentColor" />
              </svg>
              <span>Appearance</span>
            </button>

            <button type="button" onClick={() => setActiveTab('api')} className={tabBtnClass('api')}>
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
              </svg>
              <span>API Key</span>
            </button>

            <button type="button" onClick={() => setActiveTab('shortcuts')} className={tabBtnClass('shortcuts')}>
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
              </svg>
              <span>Shortcuts</span>
            </button>
          </aside>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {activeTab === 'appearance' ? (
              <AppearanceTab theme={theme} onSetTheme={onSetTheme} />
            ) : activeTab === 'shortcuts' ? (
              <ShortcutsTab />
            ) : (
              <ApiKeyTab
                selectedProvider={apiKey.selectedProvider}
                apiKeyInput={apiKey.apiKeyInput}
                ollamaUrlInput={apiKey.ollamaUrlInput}
                ollamaModelInput={apiKey.ollamaModelInput}
                showKey={apiKey.showKey}
                status={apiKey.status}
                providerStatus={apiKey.providerStatus}
                providerLabel={apiKey.providerLabel}
                isLoadingStatus={apiKey.isLoadingStatus}
                isSaving={apiKey.isSaving}
                feedback={apiKey.feedback}
                onSelectProvider={(prov) => void apiKey.handleSelectProvider(prov)}
                onApiKeyInputChange={apiKey.setApiKeyInput}
                onOllamaUrlChange={apiKey.setOllamaUrlInput}
                onOllamaModelChange={apiKey.setOllamaModelInput}
                onToggleShowKey={() => apiKey.setShowKey((prev) => !prev)}
                onSaveKey={(e) => void apiKey.handleSaveKey(e)}
                onClearKey={() => void apiKey.handleClearKey()}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
