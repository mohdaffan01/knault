import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchApiKeyStatus,
  saveAiApiKey,
  type AiProvider,
  type ApiKeyStatus,
} from '../../lib/api';

const DEFAULT_OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
const DEFAULT_OLLAMA_MODEL = 'llama3.2';

function labelForProvider(provider: AiProvider): string {
  if (provider === 'ollama') return 'Ollama';
  return provider === 'groq' ? 'Groq' : 'Gemini';
}

export function useApiKeySettings(
  isOpen: boolean,
  onQuotaStatusChange?: (exceeded: boolean) => void,
) {
  const [selectedProvider, setSelectedProvider] = useState<AiProvider>('groq');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [ollamaUrlInput, setOllamaUrlInput] = useState(DEFAULT_OLLAMA_BASE_URL);
  const [ollamaModelInput, setOllamaModelInput] = useState(DEFAULT_OLLAMA_MODEL);
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState<ApiKeyStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setApiKeyInput('');
      setShowKey(false);
      return;
    }
    let cancelled = false;
    setIsLoadingStatus(true);
    setFeedback(null);
    fetchApiKeyStatus()
      .then((res) => {
        if (!cancelled) {
          setStatus(res);
          setSelectedProvider(res.provider || 'groq');
          if (res.ollama?.baseUrl) setOllamaUrlInput(res.ollama.baseUrl);
          if (res.ollama?.model) setOllamaModelInput(res.ollama.model);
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
    selectedProvider === 'ollama'
      ? status?.ollama
      : selectedProvider === 'groq'
        ? status?.groq
        : status?.gemini;
  const providerLabel = labelForProvider(selectedProvider);

  const handleSaveKey = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedProvider === 'ollama') {
      const trimmedUrl = ollamaUrlInput.trim();
      const trimmedModel = ollamaModelInput.trim() || DEFAULT_OLLAMA_MODEL;
      if (!trimmedUrl) {
        setFeedback({
          type: 'error',
          message: 'Please enter a valid Ollama base URL (e.g. http://127.0.0.1:11434).',
        });
        return;
      }
      setIsSaving(true);
      setFeedback(null);
      try {
        const updated = await saveAiApiKey({
          provider: 'ollama',
          baseUrl: trimmedUrl,
          model: trimmedModel,
          action: 'save',
        });
        setStatus(updated);
        if (updated.ollama?.baseUrl) setOllamaUrlInput(updated.ollama.baseUrl);
        if (updated.ollama?.model) setOllamaModelInput(updated.ollama.model);
        onQuotaStatusChange?.(Boolean(updated.quotaExceeded));
        setFeedback({
          type: 'success',
          message: 'Ollama configuration saved and activated.',
        });
      } catch (err) {
        setFeedback({
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Failed to save Ollama configuration.',
        });
      } finally {
        setIsSaving(false);
      }
      return;
    }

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
    const nextStatus =
      next === 'ollama'
        ? status?.ollama
        : next === 'groq'
          ? status?.groq
          : status?.gemini;
    if (nextStatus?.hasKey && status?.provider !== next) {
      try {
        const updated = await saveAiApiKey({ provider: next, action: 'select' });
        setStatus(updated);
        onQuotaStatusChange?.(Boolean(updated.quotaExceeded));
        setFeedback({
          type: 'success',
          message: `Switched active AI provider to ${labelForProvider(next)}.`,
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
      const envVar =
        selectedProvider === 'ollama'
          ? 'OLLAMA_BASE_URL'
          : selectedProvider === 'groq'
            ? 'GROQ_API_KEY'
            : 'GEMINI_API_KEY';
      setFeedback({
        type: 'error',
        message: `This setting is loaded from server apps/api/.env. Clear ${envVar} there to remove it.`,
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
        selectedProvider === 'ollama'
          ? updated.ollama
          : selectedProvider === 'groq'
            ? updated.groq
            : updated.gemini;
      setFeedback({
        type: 'success',
        message:
          nextStatus?.source === 'env'
            ? `Custom ${providerLabel} setting removed. Reverted to server .env setting.`
            : selectedProvider === 'ollama'
              ? 'Ollama configuration removed.'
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
    ollamaUrlInput,
    setOllamaUrlInput,
    ollamaModelInput,
    setOllamaModelInput,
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
