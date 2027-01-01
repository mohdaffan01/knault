// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiKeyStatus } from '../lib/api';
import { SettingsModal } from './SettingsModal';

vi.mock('../lib/api', () => ({
  fetchApiKeyStatus: vi.fn(),
  saveAiApiKey: vi.fn(),
}));

import { fetchApiKeyStatus, saveAiApiKey } from '../lib/api';

const mockedFetchStatus = vi.mocked(fetchApiKeyStatus);
const mockedSaveApiKey = vi.mocked(saveAiApiKey);

function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function makeStatus(overrides: Partial<ApiKeyStatus> = {}): ApiKeyStatus {
  const groq = overrides.groq ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    model: 'llama-3.3-70b-versatile',
  };
  const gemini = overrides.gemini ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    model: 'gemini-2.0-flash',
  };
  const provider = overrides.provider ?? 'groq';
  const ollama = overrides.ollama ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    baseUrl: '',
    model: 'llama3.2',
  };
  const active =
    provider === 'ollama' ? ollama : provider === 'groq' ? groq : gemini;
  return {
    provider,
    hasKey: active.hasKey,
    source: active.source,
    maskedKey: active.maskedKey,
    model: active.model,
    quotaExceeded: overrides.quotaExceeded ?? false,
    groq,
    gemini,
    ollama,
  };
}

function findButton(container: HTMLElement, text: string): HTMLButtonElement {
  const match = Array.from(container.querySelectorAll('button')).find((btn) =>
    btn.textContent?.includes(text),
  );
  if (!match) {
    throw new Error(`Button containing "${text}" not found`);
  }
  return match;
}

describe('SettingsModal', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderModal(
    props: Partial<Parameters<typeof SettingsModal>[0]> = {},
  ) {
    const onSetTheme = props.onSetTheme ?? vi.fn();
    const onClose = props.onClose ?? vi.fn();
    const onQuotaStatusChange = props.onQuotaStatusChange ?? vi.fn();

    await act(async () => {
      root.render(
        <SettingsModal
          isOpen={props.isOpen ?? true}
          theme={props.theme ?? 'dark'}
          onSetTheme={onSetTheme}
          onQuotaStatusChange={onQuotaStatusChange}
          onClose={onClose}
        />,
      );
      await Promise.resolve();
    });

    return { onSetTheme, onClose, onQuotaStatusChange };
  }

  it('renders nothing when closed and opens on the Appearance tab by default', async () => {
    await renderModal({ isOpen: false });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(mockedFetchStatus).not.toHaveBeenCalled();

    mockedFetchStatus.mockResolvedValueOnce(makeStatus());
    await renderModal({ isOpen: true });

    expect(container.querySelector('[role="dialog"]')).not.toBeNull();
    expect(container.textContent).toContain('Appearance');
    expect(mockedFetchStatus).toHaveBeenCalledTimes(1);
  });

  it('displays Missing status, quota warning, and disables Remove API Key when no key exists', async () => {
    mockedFetchStatus.mockResolvedValueOnce(
      makeStatus({
        provider: 'groq',
        quotaExceeded: true,
        groq: {
          hasKey: false,
          source: 'none',
          maskedKey: '',
          model: 'llama-3.3-70b-versatile',
          quotaExceeded: true,
          quotaMessage: 'Rate limit exceeded (429)',
        },
      }),
    );

    const { onQuotaStatusChange } = await renderModal();
    expect(onQuotaStatusChange).toHaveBeenCalledWith(true);

    await act(async () => {
      findButton(container, 'API Key').click();
    });

    expect(container.textContent).toContain('Quota Full');
    expect(container.textContent).toContain('Rate limit exceeded (429)');
    expect(container.textContent).toContain('No Groq API key configured');

    const removeBtn = findButton(container, 'Remove API Key');
    expect(removeBtn.disabled).toBe(true);
  });

  it('validates empty input and saves a trimmed API key with the exact payload', async () => {
    mockedFetchStatus.mockResolvedValueOnce(makeStatus({ provider: 'groq' }));
    mockedSaveApiKey.mockResolvedValueOnce(
      makeStatus({
        provider: 'groq',
        quotaExceeded: false,
        groq: {
          hasKey: true,
          source: 'user',
          maskedKey: 'gsk_...1234',
          model: 'llama-3.3-70b-versatile',
        },
      }),
    );

    const { onQuotaStatusChange } = await renderModal();

    await act(async () => {
      findButton(container, 'API Key').click();
    });

    const form = container.querySelector('form');
    const input = container.querySelector<HTMLInputElement>('#ai-api-key-input');
    expect(form).not.toBeNull();
    expect(input).not.toBeNull();

    await act(async () => {
      setValue(input!, '   ');
      form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(mockedSaveApiKey).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Please enter a valid Groq API key.');

    await act(async () => {
      setValue(input!, '  gsk_test_key_1234  ');
    });
    expect(input!.value).toBe('  gsk_test_key_1234  ');

    await act(async () => {
      form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });

    expect(mockedSaveApiKey).toHaveBeenCalledTimes(1);
    expect(mockedSaveApiKey).toHaveBeenCalledWith({
      provider: 'groq',
      apiKey: 'gsk_test_key_1234',
      action: 'save',
    });
    expect(input!.value).toBe('');
    expect(onQuotaStatusChange).toHaveBeenLastCalledWith(false);
    expect(container.textContent).toContain('Groq API key saved and activated.');
    expect(container.textContent).toContain('Active');
  });

  it('switches providers, blocks removing .env keys, and closes on Escape', async () => {
    mockedFetchStatus.mockResolvedValueOnce(
      makeStatus({
        provider: 'groq',
        groq: {
          hasKey: true,
          source: 'env',
          maskedKey: 'gsk_...env',
          model: 'llama-3.3-70b-versatile',
        },
        gemini: {
          hasKey: true,
          source: 'user',
          maskedKey: 'AIza...99',
          model: 'gemini-2.0-flash',
        },
      }),
    );
    mockedSaveApiKey.mockResolvedValueOnce(
      makeStatus({
        provider: 'gemini',
        groq: {
          hasKey: true,
          source: 'env',
          maskedKey: 'gsk_...env',
          model: 'llama-3.3-70b-versatile',
        },
        gemini: {
          hasKey: true,
          source: 'user',
          maskedKey: 'AIza...99',
          model: 'gemini-2.0-flash',
        },
      }),
    );

    const { onClose } = await renderModal();

    await act(async () => {
      findButton(container, 'API Key').click();
    });

    const removeBtn = findButton(container, 'Remove API Key');
    expect(removeBtn.disabled).toBe(false);

    await act(async () => {
      removeBtn.click();
    });
    expect(mockedSaveApiKey).not.toHaveBeenCalled();
    expect(container.textContent).toContain('apps/api/.env');

    await act(async () => {
      findButton(container, 'Gemini').click();
      await Promise.resolve();
    });

    expect(mockedSaveApiKey).toHaveBeenCalledWith({
      provider: 'gemini',
      action: 'select',
    });
    expect(container.textContent).toContain('Switched active AI provider to Gemini.');

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('configures local Ollama URL and model without requiring an API key', async () => {
    mockedFetchStatus.mockResolvedValueOnce(
      makeStatus({
        provider: 'groq',
        ollama: {
          hasKey: false,
          source: 'none',
          maskedKey: '',
          baseUrl: '',
          model: 'llama3.2',
        },
      }),
    );
    mockedSaveApiKey.mockResolvedValueOnce(
      makeStatus({
        provider: 'ollama',
        ollama: {
          hasKey: true,
          source: 'user',
          maskedKey: 'http://127.0.0.1:11434',
          baseUrl: 'http://127.0.0.1:11434',
          model: 'mistral',
        },
      }),
    );

    await renderModal();

    await act(async () => {
      findButton(container, 'API Key').click();
    });

    await act(async () => {
      findButton(container, 'Ollama (Local)').click();
    });

    const urlInput = container.querySelector<HTMLInputElement>('#ollama-base-url-input');
    const modelInput = container.querySelector<HTMLInputElement>('#ollama-model-input');
    const form = container.querySelector('form');
    expect(urlInput).not.toBeNull();
    expect(modelInput).not.toBeNull();
    expect(form).not.toBeNull();

    await act(async () => {
      setValue(urlInput!, 'http://127.0.0.1:11434');
      setValue(modelInput!, 'mistral');
    });

    await act(async () => {
      form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });

    expect(mockedSaveApiKey).toHaveBeenCalledWith({
      provider: 'ollama',
      baseUrl: 'http://127.0.0.1:11434',
      model: 'mistral',
      action: 'save',
    });
    expect(container.textContent).toContain('Ollama configuration saved and activated.');
    expect(container.textContent).toContain('http://127.0.0.1:11434');
  });
});
