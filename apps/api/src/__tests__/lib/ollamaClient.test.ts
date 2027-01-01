import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  callOllamaChat,
  DEFAULT_OLLAMA_BASE_URL,
  DEFAULT_OLLAMA_MODEL,
  normalizeOllamaBaseUrl,
} from '../../rag/ollamaClient.js';

describe('ollamaClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes valid http/https base URLs and rejects invalid schemes', () => {
    expect(normalizeOllamaBaseUrl('  http://127.0.0.1:11434///  ')).toBe(
      DEFAULT_OLLAMA_BASE_URL,
    );
    expect(normalizeOllamaBaseUrl('https://ollama.internal/api')).toBe(
      'https://ollama.internal/api',
    );
    expect(normalizeOllamaBaseUrl('ftp://127.0.0.1:11434')).toBeNull();
    expect(normalizeOllamaBaseUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeOllamaBaseUrl('not-a-url')).toBeNull();
    expect(normalizeOllamaBaseUrl('   ')).toBeNull();
  });

  it('returns 400 without calling fetch for invalid base URLs', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await callOllamaChat('ftp://invalid', 'Hello');
    expect(result.status).toBe(400);
    expect(result.errorMessage).toMatch(/Invalid Ollama base URL/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('posts to /api/chat with json format when requested and returns assistant text', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            model: 'llama3.2',
            done_reason: 'stop',
            message: { content: '  {"children":[]}  ' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const result = await callOllamaChat(`${DEFAULT_OLLAMA_BASE_URL}/`, 'Build tree', {
      model: DEFAULT_OLLAMA_MODEL,
      jsonMode: true,
      maxTokens: 1024,
    });

    expect(result).toEqual({
      status: 200,
      text: '{"children":[]}',
      modelUsed: 'llama3.2',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${DEFAULT_OLLAMA_BASE_URL}/api/chat`);
    const body = JSON.parse(String(init?.body)) as {
      model: string;
      stream: boolean;
      format?: string;
      options: { num_predict: number };
    };
    expect(body.model).toBe('llama3.2');
    expect(body.stream).toBe(false);
    expect(body.format).toBe('json');
    expect(body.options.num_predict).toBe(1024);
  });

  it('returns clear 503 error when Ollama server is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new TypeError('fetch failed'),
    );

    const result = await callOllamaChat(DEFAULT_OLLAMA_BASE_URL, 'Hello');
    expect(result.status).toBe(503);
    expect(result.errorMessage).toMatch(/Cannot reach Ollama server/i);
    expect(result.errorMessage).toMatch(/ollama serve/i);
  });

  it('adds ollama pull hint on 404 model not found', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('model "missing-model" not found', { status: 404 }),
    );

    const result = await callOllamaChat(DEFAULT_OLLAMA_BASE_URL, 'Hello', {
      model: 'missing-model',
    });
    expect(result.status).toBe(404);
    expect(result.errorMessage).toMatch(/ollama pull missing-model/i);
  });

  it('handles invalid JSON, empty output, and truncated length responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('not json', { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ model: 'llama3.2', message: { content: '   ' } }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            model: 'llama3.2',
            done_reason: 'length',
            message: { content: 'partial' },
          }),
          { status: 200 },
        ),
      );

    const badJson = await callOllamaChat(DEFAULT_OLLAMA_BASE_URL, 'Hello');
    expect(badJson.status).toBe(502);
    expect(badJson.errorMessage).toMatch(/Invalid JSON/i);

    const empty = await callOllamaChat(DEFAULT_OLLAMA_BASE_URL, 'Hello');
    expect(empty.status).toBe(502);
    expect(empty.errorMessage).toMatch(/empty response/i);

    const truncated = await callOllamaChat(DEFAULT_OLLAMA_BASE_URL, 'Hello');
    expect(truncated.status).toBe(502);
    expect(truncated.errorMessage).toMatch(/truncated/i);
  });
});
