export const DEFAULT_OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
export const DEFAULT_OLLAMA_MODEL = 'llama3.2';

export interface OllamaChatResult {
  status: number;
  text?: string;
  modelUsed?: string;
  errorMessage?: string;
}

/**
 * Validates and normalizes an Ollama base URL (http/https only, no trailing slash).
 * Returns null if the input is not a valid HTTP(S) URL.
 */
export function normalizeOllamaBaseUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  return parsed.toString().replace(/\/+$/, '');
}

export async function callOllamaChat(
  baseUrl: string,
  prompt: string,
  options: {
    model?: string;
    jsonMode?: boolean;
    maxTokens?: number;
    timeoutMs?: number;
  } = {},
): Promise<OllamaChatResult> {
  const normalizedBase = normalizeOllamaBaseUrl(baseUrl);
  if (!normalizedBase) {
    return {
      status: 400,
      errorMessage: `Invalid Ollama base URL: "${baseUrl}". Expected an http:// or https:// URL (e.g. ${DEFAULT_OLLAMA_BASE_URL}).`,
    };
  }

  const model = options.model?.trim() || DEFAULT_OLLAMA_MODEL;
  const endpoint = `${normalizedBase}/api/chat`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(options.timeoutMs ?? 120_000),
      body: JSON.stringify({
        model,
        stream: false,
        ...(options.jsonMode ? { format: 'json' } : {}),
        options: {
          temperature: 0.1,
          num_predict: Math.max(1, Math.floor(options.maxTokens ?? 4096)),
        },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      status: 503,
      errorMessage: `Cannot reach Ollama server at ${normalizedBase}. Make sure Ollama is running (e.g. "ollama serve"). Details: ${detail}`,
    };
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const hint =
      response.status === 404
        ? ` Check that model "${model}" is installed ("ollama pull ${model}").`
        : '';
    return {
      status: response.status,
      errorMessage: `Ollama API error (${response.status}, ${model}): ${errText.slice(0, 220) || response.statusText}.${hint}`,
    };
  }

  let data: {
    model?: string;
    done_reason?: string;
    message?: { content?: string };
    error?: string;
  };
  try {
    data = (await response.json()) as typeof data;
  } catch (err) {
    return {
      status: 502,
      errorMessage: `Invalid JSON response from Ollama (${model}): ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (data.error) {
    return {
      status: 502,
      errorMessage: `Ollama API (${model}) returned an error: ${String(data.error).slice(0, 220)}`,
    };
  }

  if (data.done_reason === 'length') {
    return {
      status: 502,
      errorMessage: `Ollama API (${model}) response was truncated (done_reason: length).`,
    };
  }

  const text = data.message?.content?.trim();
  if (!text) {
    return {
      status: 502,
      errorMessage: `Ollama API (${model}) returned an empty response.`,
    };
  }

  return {
    status: 200,
    text,
    modelUsed: data.model?.trim() || model,
  };
}
