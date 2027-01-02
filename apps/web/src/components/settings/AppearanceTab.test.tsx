// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppearanceTab } from './AppearanceTab';
import type { ThemeMode } from '../Navbar';

describe('AppearanceTab', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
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

  function render(theme: ThemeMode, onSetTheme = vi.fn()) {
    act(() => {
      root.render(
        <AppearanceTab theme={theme} onSetTheme={onSetTheme} />,
      );
    });

    return onSetTheme;
  }

  it('renders the Appearance heading and description', () => {
    render('light');

    expect(container.textContent).toContain('Appearance');
    expect(container.textContent).toContain('Choose the theme for knault.');
  });

  it('renders all four theme options', () => {
    render('light');

    expect(container.textContent).toContain('Light');
    expect(container.textContent).toContain('Dark');
    expect(container.textContent).toContain('Midnight Violet');
    expect(container.textContent).toContain('Lavender Light');
  });

  it.each([
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['midnight-violet', 'Midnight Violet'],
    ['lavender-light', 'Lavender Light'],
  ] as const)('indicates %s as the active theme', (theme, label) => {
    render(theme);

    const buttons = Array.from(container.querySelectorAll('button'));
    const selectedButton = buttons.find((button) =>
      button.textContent?.includes(label),
    );

    expect(selectedButton).toBeDefined();
    expect(selectedButton?.className).toContain('border-indigo-500');
    expect(selectedButton?.querySelector('svg')).not.toBeNull();
  });

  it.each([
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['midnight-violet', 'Midnight Violet'],
    ['lavender-light', 'Lavender Light'],
  ] as const)('calls onSetTheme with %s when %s is selected', (theme, label) => {
    const onSetTheme = render('light');

    const buttons = Array.from(container.querySelectorAll('button'));
    const selectedButton = buttons.find((button) =>
      button.textContent?.includes(label),
    );

    expect(selectedButton).toBeDefined();

    act(() => {
      selectedButton?.click();
    });

    expect(onSetTheme).toHaveBeenCalledWith(theme);
    expect(onSetTheme).toHaveBeenCalledTimes(1);
  });
});
