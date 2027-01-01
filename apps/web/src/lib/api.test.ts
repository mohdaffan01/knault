import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchApiKeyStatus, saveAiApiKey } from './api';

describe('settings API client helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches provider status including local Ollama settings', async () => {
    const payload = {
      provider: 'ollama' as const,
      hasKey: true,
      source: 'user' as const,
      maskedKey: 'http://127.0.0.1:11434',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'llama3.2',
      gemini: { hasKey: false, source: 'none' as const, maskedKey: '', model: 'gemini-3.5-flash-lite' },
      groq: { hasKey: false, source: 'none' as const, maskedKey: '', model: 'openai/gpt-oss-120b' },
      ollama: {
        hasKey: true,
        source: 'user' as const,
        maskedKey: 'http://127.0.0.1:11434',
        baseUrl: 'http://127.0.0.1:11434',
        model: 'llama3.2',
      },
    };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(payload), { status: 200 }),
      );

    const status = await fetchApiKeyStatus();
    expect(status).toEqual(payload);
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringMatching(/\/settings\/api-key$/));
  });

  it('posts Ollama save payload and surfaces server validation errors', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            provider: 'ollama',
            hasKey: true,
            source: 'user',
            maskedKey: 'http://127.0.0.1:11434',
            model: 'llama3.2',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'baseUrl must be a valid http:// or https:// URL' }),
          { status: 400 },
        ),
      );

    const saved = await saveAiApiKey({
      provider: 'ollama',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'llama3.2',
      action: 'save',
    });
    expect(saved.provider).toBe('ollama');
    const [, init] = fetchSpy.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      provider: 'ollama',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'llama3.2',
      action: 'save',
    });

    await expect(
      saveAiApiKey({
        provider: 'ollama',
        baseUrl: 'invalid',
        action: 'save',
      }),
    ).rejects.toThrow(/valid http:\/\/ or https:\/\/ URL/i);
  });
});
