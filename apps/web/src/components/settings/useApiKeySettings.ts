import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  fetchApiKeyStatus,
  saveAiApiKey,
  type AiProvider,
  type ApiKeyStatus,
  AI_PROVIDER_LABELS,
} from '../../lib/api';

export function useApiKeySettings(
  isOpen: boolean,
  onQuotaStatusChange?: (exceeded: boolean) => void,
) {
  const [selectedProvider, setSelectedProvider] = useState<AiProvider>('groq');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState<ApiKeyStatus | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const onQuotaStatusChangeRef = useRef(onQuotaStatusChange);
  useEffect(() => {
    onQuotaStatusChangeRef.current = onQuotaStatusChange;
  }, [onQuotaStatusChange]);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [openGeneration, setOpenGeneration] = useState(() => (isOpen ? 1 : 0));
  const [loadedGeneration, setLoadedGeneration] = useState(0);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setOpenGeneration((g) => g + 1);
      setFeedback(null);
    } else {
      setApiKeyInput('');
      setShowKey(false);
    }
  }

  const isLoadingStatus = isOpen && loadedGeneration !== openGeneration;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetchApiKeyStatus()
      .then((res) => {
        if (!cancelled) {
          setStatus(res);
          setSelectedProvider(res.provider || 'groq');
          onQuotaStatusChangeRef.current?.(Boolean(res.quotaExceeded));
        }
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoadedGeneration(openGeneration);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, openGeneration]);

  const providerStatus = status?.[selectedProvider];
  const providerLabel = AI_PROVIDER_LABELS[selectedProvider].replace(' (Free & Fast)', '');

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
    if (isSaving) return;
    setSelectedProvider(next);
    setApiKeyInput('');
    setShowKey(false);
    setFeedback(null);
    const nextStatus = status?.[next];
    if (nextStatus?.hasKey && status?.provider !== next) {
      try {
        const updated = await saveAiApiKey({ provider: next, action: 'select' });
        setStatus(updated);
        onQuotaStatusChange?.(Boolean(updated.quotaExceeded));
        setFeedback({
          type: 'success',
          message: `Switched active AI provider to ${AI_PROVIDER_LABELS[next].replace(' (Free & Fast)', '')}.`,
        });
      } catch (err) {
        setFeedback({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Failed to switch AI provider.',
        });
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
      const nextStatus = updated[selectedProvider];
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
