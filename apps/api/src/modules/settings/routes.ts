import path from 'node:path';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { readJsonFileSafe, writeJsonFileAtomic } from '../../lib/jsonFile.js';
import {
  DEFAULT_OLLAMA_BASE_URL,
  DEFAULT_OLLAMA_MODEL,
  normalizeOllamaBaseUrl,
} from '../../rag/ollamaClient.js';
import type { AiProvider, RagSystem } from '../../rag/pipeline.js';

interface StoredSettings {
  provider?: AiProvider;
  geminiApiKey?: string;
  groqApiKey?: string;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
}

const SETTINGS_FILE = path.resolve(process.cwd(), 'data', 'settings.json');

function isAiProvider(value: unknown): value is AiProvider {
  return value === 'gemini' || value === 'groq' || value === 'ollama';
}

export function loadStoredSettings(): StoredSettings {
  const parsed = readJsonFileSafe<Partial<StoredSettings> | null>(
    SETTINGS_FILE,
    null,
    'Settings',
  );
  if (!parsed || typeof parsed !== 'object') return {};
  return {
    provider: isAiProvider(parsed.provider) ? parsed.provider : undefined,
    geminiApiKey:
      typeof parsed.geminiApiKey === 'string'
        ? parsed.geminiApiKey.trim()
        : '',
    groqApiKey:
      typeof parsed.groqApiKey === 'string' ? parsed.groqApiKey.trim() : '',
    ollamaBaseUrl:
      typeof parsed.ollamaBaseUrl === 'string'
        ? (normalizeOllamaBaseUrl(parsed.ollamaBaseUrl) ?? '')
        : '',
    ollamaModel:
      typeof parsed.ollamaModel === 'string' ? parsed.ollamaModel.trim() : '',
  };
}

function saveSettingsToDisk(settings: StoredSettings): void {
  const clean: StoredSettings = {};
  if (isAiProvider(settings.provider)) {
    clean.provider = settings.provider;
  }
  if (settings.geminiApiKey?.trim()) {
    clean.geminiApiKey = settings.geminiApiKey.trim();
  }
  if (settings.groqApiKey?.trim()) {
    clean.groqApiKey = settings.groqApiKey.trim();
  }
  if (settings.ollamaBaseUrl?.trim()) {
    clean.ollamaBaseUrl = settings.ollamaBaseUrl.trim();
  }
  if (settings.ollamaModel?.trim()) {
    clean.ollamaModel = settings.ollamaModel.trim();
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
  envKeys: {
    geminiApiKey: string;
    groqApiKey: string;
    ollamaBaseUrl?: string;
    ollamaModel?: string;
  },
): Router {
  const router = Router();

  const buildStatus = () => {
    const stored = loadStoredSettings();
    const userGemini = stored.geminiApiKey?.trim() ?? '';
    const userGroq = stored.groqApiKey?.trim() ?? '';
    const userOllamaUrl = stored.ollamaBaseUrl?.trim() ?? '';
    const envGemini = envKeys.geminiApiKey.trim();
    const envGroq = envKeys.groqApiKey.trim();
    const envOllamaUrl = envKeys.ollamaBaseUrl?.trim() ?? '';

    const geminiQuota = ragSystem.quotaState.gemini;
    const groqQuota = ragSystem.quotaState.groq;
    const ollamaQuota = ragSystem.quotaState.ollama;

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

    const ollama = userOllamaUrl
      ? {
          hasKey: true,
          source: 'user' as const,
          maskedKey: userOllamaUrl,
          baseUrl: userOllamaUrl,
          model: ragSystem.ollamaModel,
          quotaExceeded: ollamaQuota.exceeded,
          quotaMessage: ollamaQuota.message,
          quotaAt: ollamaQuota.at,
        }
      : envOllamaUrl
        ? {
            hasKey: true,
            source: 'env' as const,
            maskedKey: envOllamaUrl,
            baseUrl: envOllamaUrl,
            model: ragSystem.ollamaModel,
            quotaExceeded: ollamaQuota.exceeded,
            quotaMessage: ollamaQuota.message,
            quotaAt: ollamaQuota.at,
          }
        : {
            hasKey: false,
            source: 'none' as const,
            maskedKey: '',
            baseUrl: '',
            model: ragSystem.ollamaModel,
            quotaExceeded: false,
            quotaMessage: null,
            quotaAt: null,
          };

    const provider = ragSystem.activeProvider;
    const active =
      provider === 'groq' ? groq : provider === 'ollama' ? ollama : gemini;

    return {
      provider,
      gemini,
      groq,
      ollama,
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
      baseUrl?: unknown;
      model?: unknown;
      action?: unknown;
    };

    if (!isAiProvider(body.provider)) {
      res.status(400).json({
        error: "Invalid provider. Expected 'gemini', 'groq', or 'ollama'.",
      });
      return;
    }
    const targetProvider: AiProvider = body.provider;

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
      if (targetProvider === 'ollama') {
        stored.ollamaBaseUrl = '';
        stored.ollamaModel = '';
        if (stored.provider === 'ollama') {
          stored.provider =
            stored.groqApiKey || envKeys.groqApiKey ? 'groq' : 'gemini';
        }
      } else if (targetProvider === 'groq') {
        stored.groqApiKey = '';
        if (stored.provider === 'groq') {
          stored.provider =
            stored.geminiApiKey || envKeys.geminiApiKey
              ? 'gemini'
              : stored.ollamaBaseUrl || envKeys.ollamaBaseUrl
                ? 'ollama'
                : 'gemini';
        }
      } else {
        stored.geminiApiKey = '';
        if (stored.provider === 'gemini') {
          stored.provider =
            stored.groqApiKey || envKeys.groqApiKey
              ? 'groq'
              : stored.ollamaBaseUrl || envKeys.ollamaBaseUrl
                ? 'ollama'
                : 'gemini';
        }
      }
    } else if (targetProvider === 'ollama') {
      const rawUrl =
        typeof body.baseUrl === 'string'
          ? body.baseUrl
          : typeof body.apiKey === 'string'
            ? body.apiKey
            : '';
      const normalizedUrl = normalizeOllamaBaseUrl(rawUrl);
      if (!normalizedUrl) {
        res.status(400).json({
          error: `baseUrl must be a valid http:// or https:// URL when saving Ollama (e.g. ${DEFAULT_OLLAMA_BASE_URL}).`,
        });
        return;
      }
      const nextModel =
        typeof body.model === 'string' && body.model.trim()
          ? body.model.trim()
          : stored.ollamaModel || envKeys.ollamaModel?.trim() || DEFAULT_OLLAMA_MODEL;
      stored.ollamaBaseUrl = normalizedUrl;
      stored.ollamaModel = nextModel;
      stored.provider = 'ollama';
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
      } else {
        stored.geminiApiKey = apiKey;
        stored.provider = 'gemini';
      }
    }

    saveSettingsToDisk(stored);
    const nextGeminiKey = stored.geminiApiKey?.trim() || envKeys.geminiApiKey.trim();
    const nextGroqKey = stored.groqApiKey?.trim() || envKeys.groqApiKey.trim();
    const nextOllamaUrl =
      stored.ollamaBaseUrl?.trim() || envKeys.ollamaBaseUrl?.trim() || '';
    const nextOllamaModel =
      stored.ollamaModel?.trim() || envKeys.ollamaModel?.trim() || DEFAULT_OLLAMA_MODEL;
    // Only update keys that actually changed so switching provider preserves the other provider's quota state.
    if (nextGeminiKey !== ragSystem.geminiApiKey) {
      ragSystem.setGeminiApiKey(nextGeminiKey);
    }
    if (nextGroqKey !== ragSystem.groqApiKey) {
      ragSystem.setGroqApiKey(nextGroqKey);
    }
    if (
      nextOllamaUrl !== ragSystem.ollamaBaseUrl ||
      nextOllamaModel !== ragSystem.ollamaModel
    ) {
      ragSystem.setOllamaConfig(nextOllamaUrl, nextOllamaModel);
    }
    ragSystem.setAiProvider(
      stored.provider ??
        (ragSystem.groqApiKey && !ragSystem.geminiApiKey
          ? 'groq'
          : ragSystem.ollamaBaseUrl && !ragSystem.geminiApiKey && !ragSystem.groqApiKey
            ? 'ollama'
            : 'gemini'),
    );

    res.json(buildStatus());
  });

  return router;
}
