import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildTestApp, withTestServer } from '../helpers/testServer.js';
import { useTempWorkspace, type TempWorkspace } from '../helpers/tempWorkspace.js';

describe('settings routes', () => {
  let ws: TempWorkspace;

  beforeEach(() => {
    vi.resetModules();
    ws = useTempWorkspace('knault-settings-route-');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    ws.restore();
  });

  it('returns masked env key status, saves user key, switches provider, and reverts on remove', async () => {
    const { createSettingsRouter } = await import('../../modules/settings/routes.js');
    const { RagSystem } = await import('../../rag/pipeline.js');

    const ragSystem = new RagSystem({
      mode: 'local',
      geminiApiKey: 'AIzaSyEnvKey123456',
      groqApiKey: '',
      aiProvider: 'gemini',
    });
    const app = buildTestApp(
      createSettingsRouter(ragSystem, {
        geminiApiKey: 'AIzaSyEnvKey123456',
        groqApiKey: '',
      }),
    );

    await withTestServer(app, async (baseUrl) => {
      // Initial status uses masked env key for Gemini, none for Groq
      const initialRes = await fetch(`${baseUrl}/api/settings/api-key`);
      expect(initialRes.status).toBe(200);
      const initial = (await initialRes.json()) as {
        provider: string;
        source: string;
        maskedKey: string;
        groq: { hasKey: boolean; source: string };
      };
      expect(initial.provider).toBe('gemini');
      expect(initial.source).toBe('env');
      expect(initial.maskedKey).toBe('AIza••••••••3456');
      expect(initial.groq.hasKey).toBe(false);
      expect(initial.groq.source).toBe('none');

      // Save custom Groq key — activates Groq and masks key
      const saveRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'groq',
          apiKey: '  gsk_userTestKey9876  ',
          action: 'save',
        }),
      });
      expect(saveRes.status).toBe(200);
      const saved = (await saveRes.json()) as {
        provider: string;
        source: string;
        maskedKey: string;
        groq: { hasKey: boolean; source: string };
      };
      expect(saved.provider).toBe('groq');
      expect(saved.source).toBe('user');
      expect(saved.maskedKey).toBe('gsk_••••••••9876');
      expect(saved.groq.source).toBe('user');

      // Switch back to Gemini
      const selectRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'gemini', action: 'select' }),
      });
      expect(selectRes.status).toBe(200);
      const selected = (await selectRes.json()) as { provider: string; source: string };
      expect(selected.provider).toBe('gemini');
      expect(selected.source).toBe('env');

      // Remove Groq key
      const removeRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'groq', action: 'remove' }),
      });
      expect(removeRes.status).toBe(200);
      const removed = (await removeRes.json()) as {
        groq: { hasKey: boolean; source: string };
      };
      expect(removed.groq.hasKey).toBe(false);
      expect(removed.groq.source).toBe('none');
    });
  });

  it('rejects invalid provider, unknown action, or empty apiKey without wiping saved keys', async () => {
    const { createSettingsRouter } = await import('../../modules/settings/routes.js');
    const { RagSystem } = await import('../../rag/pipeline.js');

    const ragSystem = new RagSystem({
      mode: 'local',
      geminiApiKey: '',
      groqApiKey: '',
      aiProvider: 'gemini',
    });
    const app = buildTestApp(
      createSettingsRouter(ragSystem, {
        geminiApiKey: '',
        groqApiKey: '',
      }),
    );

    await withTestServer(app, async (baseUrl) => {
      // Save a valid key first
      const saveRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'groq',
          apiKey: 'gsk_keepThisKey9999',
          action: 'save',
        }),
      });
      expect(saveRes.status).toBe(200);

      // Invalid provider -> 400
      const badProviderRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'openai', action: 'save', apiKey: 'sk-123' }),
      });
      expect(badProviderRes.status).toBe(400);

      // Unknown action (typo) -> 400
      const badActionRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'groq', action: 'delete' }),
      });
      expect(badActionRes.status).toBe(400);

      // Missing/blank apiKey on save -> 400
      const emptyKeyRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'groq', action: 'save', apiKey: '   ' }),
      });
      expect(emptyKeyRes.status).toBe(400);

      // Verify the previously saved key is still intact
      const statusRes = await fetch(`${baseUrl}/api/settings/api-key`);
      const status = (await statusRes.json()) as {
        groq: { hasKey: boolean; source: string; maskedKey: string };
      };
      expect(status.groq.hasKey).toBe(true);
      expect(status.groq.source).toBe('user');
      expect(status.groq.maskedKey).toBe('gsk_••••••••9999');
    });
  });

  it('saves, validates, selects, and removes local Ollama settings without affecting API keys', async () => {
    const { createSettingsRouter } = await import('../../modules/settings/routes.js');
    const { RagSystem } = await import('../../rag/pipeline.js');

    const ragSystem = new RagSystem({
      mode: 'local',
      geminiApiKey: '',
      groqApiKey: 'gsk_keepMe1234',
      aiProvider: 'groq',
    });
    const app = buildTestApp(
      createSettingsRouter(ragSystem, {
        geminiApiKey: '',
        groqApiKey: '',
      }),
    );

    await withTestServer(app, async (baseUrl) => {
      // Reject non-HTTP(S) URL
      const badUrlRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'ollama',
          baseUrl: 'javascript:alert(1)',
          action: 'save',
        }),
      });
      expect(badUrlRes.status).toBe(400);

      // Save valid Ollama config
      const saveRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'ollama',
          baseUrl: 'http://127.0.0.1:11434/',
          model: 'mistral',
          action: 'save',
        }),
      });
      expect(saveRes.status).toBe(200);
      const saved = (await saveRes.json()) as {
        provider: string;
        hasKey: boolean;
        model: string;
        ollama: { hasKey: boolean; source: string; baseUrl: string; model: string };
      };
      expect(saved.provider).toBe('ollama');
      expect(saved.hasKey).toBe(true);
      expect(saved.model).toBe('mistral');
      expect(saved.ollama).toMatchObject({
        hasKey: true,
        source: 'user',
        baseUrl: 'http://127.0.0.1:11434',
        model: 'mistral',
      });

      // Remove Ollama config -> falls back to Groq when configured
      const removeRes = await fetch(`${baseUrl}/api/settings/api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'ollama', action: 'remove' }),
      });
      expect(removeRes.status).toBe(200);
      const removed = (await removeRes.json()) as {
        provider: string;
        ollama: { hasKey: boolean; source: string };
      };
      expect(removed.ollama.hasKey).toBe(false);
      expect(removed.ollama.source).toBe('none');
      expect(removed.provider).toBe('groq');
    });
  });
});
