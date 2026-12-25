import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchApiKeyStatus,
  saveAiApiKey,
  type AiProvider,
  type ApiKeyStatus,
} from '../../lib/api';

export function useApiKeySettings(
  isOpen: boolean,
  onQuotaStatusChange?: (exceeded: boolean) => void,
) {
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

  return {
    selectedProvider,
    apiKeyInput,
    setApiKeyInput,
    showKey,
    setShowKey,
    status,
    providerStatus,
    providerLabel,
    isLoadingStatus,
    isSaving,
    feedback,
    handleSaveKey,
    handleSelectProvider,
    handleClearKey,
  };
}
