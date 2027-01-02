import path from 'node:path';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { readJsonFileSafe, writeJsonFileAtomic } from '../../lib/jsonFile.js';
import type { AiProvider, RagSystem } from '../../rag/pipeline.js';

type SettingsProvider = AiProvider | 'openai' | 'openrouter' | 'anthropic' | 'ollama';
type AdditionalProvider = Exclude<SettingsProvider, AiProvider>;
type AdditionalKeyField = 'openaiApiKey' | 'openrouterApiKey' | 'anthropicApiKey' | 'ollamaApiKey';

const additionalKeyFields: Record<AdditionalProvider, AdditionalKeyField> = {
  openai: 'openaiApiKey',
  openrouter: 'openrouterApiKey',
  anthropic: 'anthropicApiKey',
  ollama: 'ollamaApiKey',
};

interface StoredSettings {
  provider?: SettingsProvider;
  geminiApiKey?: string;
  groqApiKey?: string;
  openaiApiKey?: string;
  openrouterApiKey?: string;
  anthropicApiKey?: string;
  ollamaApiKey?: string;
}

function isSettingsProvider(provider: unknown): provider is SettingsProvider {
  return (
    provider === 'groq' ||
    provider === 'gemini' ||
    provider === 'openai' ||
    provider === 'openrouter' ||
    provider === 'anthropic' ||
    provider === 'ollama'
  );
}

const SETTINGS_FILE = path.resolve(process.cwd(), 'data', 'settings.json');

export function loadStoredSettings(): StoredSettings {
  const parsed = readJsonFileSafe<Partial<StoredSettings> | null>(
    SETTINGS_FILE,
    null,
    'Settings',
  );
  if (!parsed || typeof parsed !== 'object') return {};
  return {
    provider: isSettingsProvider(parsed.provider) ? parsed.provider : undefined,
    geminiApiKey:
      typeof parsed.geminiApiKey === 'string'
        ? parsed.geminiApiKey.trim()
        : '',
    groqApiKey:
      typeof parsed.groqApiKey === 'string' ? parsed.groqApiKey.trim() : '',
    openaiApiKey: typeof parsed.openaiApiKey === 'string' ? parsed.openaiApiKey.trim() : '',
    openrouterApiKey:
      typeof parsed.openrouterApiKey === 'string' ? parsed.openrouterApiKey.trim() : '',
    anthropicApiKey:
      typeof parsed.anthropicApiKey === 'string' ? parsed.anthropicApiKey.trim() : '',
    ollamaApiKey: typeof parsed.ollamaApiKey === 'string' ? parsed.ollamaApiKey.trim() : '',
  };
}

function saveSettingsToDisk(settings: StoredSettings): void {
  const clean: StoredSettings = {};
  if (settings.provider) {
    clean.provider = settings.provider;
  }
  if (settings.geminiApiKey?.trim()) {
    clean.geminiApiKey = settings.geminiApiKey.trim();
  }
  if (settings.groqApiKey?.trim()) {
    clean.groqApiKey = settings.groqApiKey.trim();
  }
  for (const field of Object.values(additionalKeyFields)) {
    const value = settings[field];
    if (typeof value === 'string' && value.trim()) clean[field] = value.trim();
  }
  writeJsonFileAtomic(SETTINGS_FILE, clean, true, {
    dirMode: 0o700,
    fileMode: 0o600,
  });
}

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}

export function createSettingsRouter(
  ragSystem: RagSystem,
  envKeys: { geminiApiKey: string; groqApiKey: string },
): Router {
  const router = Router();

  const buildStatus = () => {
    const stored = loadStoredSettings();
    const userGemini = stored.geminiApiKey?.trim() ?? '';
    const userGroq = stored.groqApiKey?.trim() ?? '';
    const envGemini = envKeys.geminiApiKey.trim();
    const envGroq = envKeys.groqApiKey.trim();

    const geminiQuota = ragSystem.quotaState.gemini;
    const groqQuota = ragSystem.quotaState.groq;

    const gemini = userGemini
      ? {
          hasKey: true,
          source: 'user' as const,
          maskedKey: maskKey(userGemini),
          model: ragSystem.geminiModel,
          quotaExceeded: geminiQuota.exceeded,
          quotaMessage: geminiQuota.message,
          quotaAt: geminiQuota.at,
        }
      : envGemini
        ? {
            hasKey: true,
            source: 'env' as const,
            maskedKey: maskKey(envGemini),
            model: ragSystem.geminiModel,
            quotaExceeded: geminiQuota.exceeded,
            quotaMessage: geminiQuota.message,
            quotaAt: geminiQuota.at,
          }
        : {
            hasKey: false,
            source: 'none' as const,
            maskedKey: '',
            model: ragSystem.geminiModel,
            quotaExceeded: false,
            quotaMessage: null,
            quotaAt: null,
          };

    const groq = userGroq
      ? {
          hasKey: true,
          source: 'user' as const,
          maskedKey: maskKey(userGroq),
          model: ragSystem.groqModel,
          quotaExceeded: groqQuota.exceeded,
          quotaMessage: groqQuota.message,
          quotaAt: groqQuota.at,
        }
      : envGroq
        ? {
            hasKey: true,
            source: 'env' as const,
            maskedKey: maskKey(envGroq),
            model: ragSystem.groqModel,
            quotaExceeded: groqQuota.exceeded,
            quotaMessage: groqQuota.message,
            quotaAt: groqQuota.at,
          }
        : {
            hasKey: false,
            source: 'none' as const,
            maskedKey: '',
            model: ragSystem.groqModel,
            quotaExceeded: false,
            quotaMessage: null,
            quotaAt: null,
          };

    const additionalStatuses = Object.fromEntries(
      (Object.keys(additionalKeyFields) as AdditionalProvider[]).map((provider) => {
        const key = stored[additionalKeyFields[provider]]?.trim() ?? '';
        return [
          provider,
          {
            hasKey: Boolean(key),
            source: key ? 'user' : 'none',
            maskedKey: maskKey(key),
            model: '',
          },
        ];
      }),
    ) as Record<AdditionalProvider, ProviderStatus>;

    const provider = stored.provider ?? ragSystem.activeProvider;
    const statuses: Record<SettingsProvider, ProviderStatus> = {
      groq,
      gemini,
      ...additionalStatuses,
    };
    const active = statuses[provider];

    return {
      provider,
      gemini,
      groq,
      ...additionalStatuses,
      hasKey: active.hasKey,
      source: active.source,
      maskedKey: active.maskedKey,
      model: active.model,
      quotaExceeded: active.quotaExceeded,
      quotaMessage: active.quotaMessage,
      quotaAt: active.quotaAt,
    };
  };

  router.get('/settings/api-key', (_req: Request, res: Response) => {
    res.json(buildStatus());
  });

  router.post('/settings/api-key', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      provider?: unknown;
      apiKey?: unknown;
      action?: unknown;
    };

    if (!isSettingsProvider(body.provider)) {
      res.status(400).json({
        error: 'Invalid provider.',
      });
      return;
    }
    const targetProvider: SettingsProvider = body.provider;

    const action = body.action ?? 'save';
    if (action !== 'save' && action !== 'remove' && action !== 'select') {
      res.status(400).json({
        error: "Invalid action. Expected 'save', 'remove', or 'select'.",
      });
      return;
    }

    const stored = loadStoredSettings();

    if (action === 'select') {
      stored.provider = targetProvider;
    } else if (action === 'remove') {
      if (targetProvider === 'groq') {
        stored.groqApiKey = '';
        if (stored.provider === 'groq') stored.provider = 'gemini';
      } else if (targetProvider === 'gemini') {
        stored.geminiApiKey = '';
        if (stored.provider === 'gemini' && (stored.groqApiKey || envKeys.groqApiKey)) {
          stored.provider = 'groq';
        }
      } else {
        stored[additionalKeyFields[targetProvider]] = '';
      }
    } else {
      const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
      if (!apiKey) {
        res.status(400).json({
          error: 'apiKey must be a non-empty string when saving.',
        });
        return;
      }
      if (targetProvider === 'groq') {
        stored.groqApiKey = apiKey;
        stored.provider = 'groq';
      } else if (targetProvider === 'gemini') {
        stored.geminiApiKey = apiKey;
        stored.provider = 'gemini';
      } else {
        stored[additionalKeyFields[targetProvider]] = apiKey;
        stored.provider = targetProvider;
      }
    }

    saveSettingsToDisk(stored);
    const nextGeminiKey = stored.geminiApiKey?.trim() || envKeys.geminiApiKey.trim();
    const nextGroqKey = stored.groqApiKey?.trim() || envKeys.groqApiKey.trim();
    // Only update keys that actually changed so switching provider preserves the other provider's quota state.
    if (nextGeminiKey !== ragSystem.geminiApiKey) {
      ragSystem.setGeminiApiKey(nextGeminiKey);
    }
    if (nextGroqKey !== ragSystem.groqApiKey) {
      ragSystem.setGroqApiKey(nextGroqKey);
    }
    const runtimeProvider = stored.provider;
    if (runtimeProvider === 'groq' || runtimeProvider === 'gemini') {
      ragSystem.setAiProvider(runtimeProvider);
    } else if (!runtimeProvider) {
      ragSystem.setAiProvider(
        ragSystem.groqApiKey && !ragSystem.geminiApiKey ? 'groq' : 'gemini',
      );
    }

    res.json(buildStatus());
  });

  return router;
}

interface ProviderStatus {
  hasKey: boolean;
  source: 'user' | 'env' | 'none';
  maskedKey: string;
  model: string;
  quotaExceeded?: boolean;
  quotaMessage?: string | null;
  quotaAt?: string | null;
}
