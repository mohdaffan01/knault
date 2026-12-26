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
});
