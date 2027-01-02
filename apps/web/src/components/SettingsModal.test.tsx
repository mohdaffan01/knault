// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiProvider, ApiKeyStatus, ProviderKeyStatus } from '../lib/api';
import { SettingsModal } from './SettingsModal';

vi.mock('../lib/api', () => ({
  AI_PROVIDER_LABELS: {
    groq: 'Groq (Free & Fast)',
    gemini: 'Gemini',
    openai: 'OpenAI',
    openrouter: 'OpenRouter',
    anthropic: 'Anthropic',
    ollama: 'Ollama',
  },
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
  const openai = overrides.openai ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    model: '',
  };
  const openrouter = overrides.openrouter ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    model: '',
  };
  const anthropic = overrides.anthropic ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    model: '',
  };
  const ollama = overrides.ollama ?? {
    hasKey: false,
    source: 'none' as const,
    maskedKey: '',
    model: '',
  };
  const provider = overrides.provider ?? 'groq';
  const providers: Record<AiProvider, ProviderKeyStatus> = {
    groq,
    gemini,
    openai,
    openrouter,
    anthropic,
    ollama,
  };
  const active = providers[provider];
  return {
    ...active,
    provider,
    quotaExceeded: overrides.quotaExceeded ?? false,
    groq,
    gemini,
    openai,
    openrouter,
    anthropic,
    ollama,
    [provider]: active,
  };
}

function withProviderStatus(
  provider: AiProvider,
  providerStatus: ProviderKeyStatus,
): ApiKeyStatus {
  return makeStatus({ provider, [provider]: providerStatus });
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

  it.each([
    ['openai', 'OpenAI'],
    ['openrouter', 'OpenRouter'],
    ['anthropic', 'Anthropic'],
    ['ollama', 'Ollama'],
  ] as const)(
    'saves, selects, masks, and removes the %s key',
    async (provider, label) => {
      const groqStatus: ProviderKeyStatus = {
        hasKey: true,
        source: 'user',
        maskedKey: `gsk_${String.fromCharCode(0x2022).repeat(8)}1234`,
        model: 'llama-3.3-70b-versatile',
      };
      const providerStatus: ProviderKeyStatus = {
        hasKey: true,
        source: 'user',
        maskedKey: `${provider.slice(0, 4)}${String.fromCharCode(0x2022).repeat(8)}1234`,
        model: '',
      };
      const savedStatus = makeStatus({
        provider,
        groq: groqStatus,
        [provider]: providerStatus,
      });
      const removedStatus = withProviderStatus(provider, {
        hasKey: false,
        source: 'none',
        maskedKey: '',
        model: '',
      });
      mockedFetchStatus.mockResolvedValueOnce(makeStatus({ groq: groqStatus }));
      mockedSaveApiKey
        .mockResolvedValueOnce(savedStatus)
        .mockResolvedValueOnce(makeStatus({ provider: 'groq', groq: groqStatus, [provider]: providerStatus }))
        .mockResolvedValueOnce(savedStatus)
        .mockResolvedValueOnce(removedStatus);

      await renderModal();
      await act(async () => {
        findButton(container, 'API Key').click();
      });

      await act(async () => {
        findButton(container, label).click();
      });
      const input = container.querySelector<HTMLInputElement>('#ai-api-key-input');
      const form = container.querySelector('form');
      expect(input).not.toBeNull();
      expect(form).not.toBeNull();

      await act(async () => {
        setValue(input!, `${provider}-secret-1234`);
        form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(mockedSaveApiKey).toHaveBeenNthCalledWith(1, {
        provider,
        apiKey: `${provider}-secret-1234`,
        action: 'save',
      });
      expect(container.textContent).toContain(`${label} API key saved and activated.`);
      expect(container.textContent).toContain(savedStatus[provider].maskedKey);

      await act(async () => {
        findButton(container, 'Groq').click();
        await Promise.resolve();
      });
      await act(async () => {
        findButton(container, label).click();
        await Promise.resolve();
      });
      expect(mockedSaveApiKey).toHaveBeenNthCalledWith(2, {
        provider: 'groq',
        action: 'select',
      });
      expect(mockedSaveApiKey).toHaveBeenNthCalledWith(3, {
        provider,
        action: 'select',
      });

      await act(async () => {
        findButton(container, 'Remove API Key').click();
        await Promise.resolve();
      });
      expect(mockedSaveApiKey).toHaveBeenNthCalledWith(4, {
        provider,
        action: 'remove',
      });
      expect(container.textContent).toContain(`${label} API key removed.`);
    },
  );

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

  it('lists Midnight Violet preset in Appearance and notifies on selection', async () => {
    mockedFetchStatus.mockResolvedValueOnce(makeStatus());
    const { onSetTheme } = await renderModal({ theme: 'midnight-violet' });

    const midnightBtn = findButton(container, 'Midnight Violet');
    expect(midnightBtn.className).toContain('border-indigo-500');
    expect(midnightBtn.querySelector('svg')).not.toBeNull();

    await act(async () => {
      midnightBtn.click();
    });
    expect(onSetTheme).toHaveBeenCalledWith('midnight-violet');
  });

  it('switches to the Graph tab, customizes a level color, and resets to defaults', async () => {
    window.localStorage.clear();
    mockedFetchStatus.mockResolvedValueOnce(makeStatus());
    await renderModal();

    const buttons = Array.from(container.querySelectorAll('aside button')).map((b) =>
      b.textContent?.trim(),
    );
    expect(buttons).toEqual(['Appearance', 'API Key', 'Shortcuts', 'Graph']);

    await act(async () => {
      findButton(container, 'Graph').click();
    });

    const resetBtn = findButton(container, 'Reset');
    expect(resetBtn.disabled).toBe(true);

    const nodeColorToggle = findButton(container, 'Node Color');
    expect(nodeColorToggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('input[aria-label="Level 1 hex color"]')).toBeNull();

    await act(async () => {
      nodeColorToggle.click();
    });
    expect(nodeColorToggle.getAttribute('aria-expanded')).toBe('true');

    const level1Hex = container.querySelector(
      'input[aria-label="Level 1 hex color"]',
    ) as HTMLInputElement;
    const level6Hex = container.querySelector(
      'input[aria-label="Level 6+ hex color"]',
    ) as HTMLInputElement;
    expect(level6Hex).not.toBeNull();

    await act(async () => {
      setValue(level1Hex, '#ff5500');
      setValue(level6Hex, '#00cc88');
    });

    expect(window.localStorage.getItem('knault:graph-level-colors')).toBe(
      JSON.stringify({ 1: '#ff5500', 6: '#00cc88' }),
    );
    expect(container.textContent).toContain('2 custom');
    expect(resetBtn.disabled).toBe(false);

    await act(async () => {
      resetBtn.click();
    });
    expect(window.localStorage.getItem('knault:graph-level-colors')).toBeNull();
    expect(resetBtn.disabled).toBe(true);
  });

  it('toggles Edge Style, persists selection, and resets to default', async () => {
    window.localStorage.clear();
    mockedFetchStatus.mockResolvedValueOnce(makeStatus());
    await renderModal();

    await act(async () => {
      findButton(container, 'Graph').click();
    });

    const resetBtn = findButton(container, 'Reset');
    expect(resetBtn.disabled).toBe(true);

    const edgeStyleToggle = findButton(container, 'Edge Style');
    expect(edgeStyleToggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('[role="radiogroup"]')).toBeNull();

    await act(async () => {
      edgeStyleToggle.click();
    });
    expect(edgeStyleToggle.getAttribute('aria-expanded')).toBe('true');

    const smoothStepBtn = findButton(container, 'Smooth Step');
    expect(smoothStepBtn.getAttribute('aria-checked')).toBe('false');

    await act(async () => {
      smoothStepBtn.click();
    });
    expect(smoothStepBtn.getAttribute('aria-checked')).toBe('true');
    expect(window.localStorage.getItem('knault:graph-edge-style')).toBe('smoothstep');
    expect(resetBtn.disabled).toBe(false);

    await act(async () => {
      resetBtn.click();
    });
    expect(window.localStorage.getItem('knault:graph-edge-style')).toBeNull();
    expect(findButton(container, 'Curved').getAttribute('aria-checked')).toBe('true');
    expect(resetBtn.disabled).toBe(true);
  });

  it('lists Lavender Light preset in Appearance and notifies on selection', async () => {
    mockedFetchStatus.mockResolvedValueOnce(makeStatus());
    const { onSetTheme } = await renderModal({ theme: 'lavender-light' });

    const lavenderBtn = findButton(container, 'Lavender Light');
    expect(lavenderBtn.className).toContain('border-indigo-500');

    await act(async () => {
      lavenderBtn.click();
    });
    expect(onSetTheme).toHaveBeenCalledWith('lavender-light');
  });
});
