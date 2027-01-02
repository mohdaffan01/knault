// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ThemeMode } from '../Navbar';
import { ThemePreviewCard } from './ThemePreviewCard';

describe('ThemePreviewCard', () => {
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

  function render(variant: ThemeMode, selected = false, onSelect = vi.fn()) {
    act(() => {
      root.render(
        <ThemePreviewCard
          variant={variant}
          selected={selected}
          onSelect={onSelect}
        />,
      );
    });

    const button = container.querySelector('button');

    if (!button) {
      throw new Error('Theme preview button was not rendered');
    }

    return { button, onSelect };
  }

  it.each([
    ['light', 'Light', 'Soft off-white surface'],
    ['dark', 'Dark', 'Easy on the eyes'],
    ['midnight-violet', 'Midnight Violet', 'Deep violet dark surface'],
    ['lavender-light', 'Lavender Light', 'Soft violet light surface'],
  ] as const)('renders the %s label and description', (variant, label, subtitle) => {
    const { button } = render(variant);

    expect(button.textContent).toContain(label);
    expect(button.textContent).toContain(subtitle);
    expect(button.type).toBe('button');
  });

  it('shows the selected theme border and checkmark', () => {
    const { button } = render('dark', true);

    expect(button.classList.contains('border-indigo-500')).toBe(true);
    expect(button.querySelector('svg')).not.toBeNull();
  });

  it('removes the selected styling and checkmark when deselected', () => {
    render('dark', true);

    const { button } = render('dark', false);

    expect(button.classList.contains('border-indigo-500')).toBe(false);
    expect(button.classList.contains('border-slate-200')).toBe(true);
    expect(button.querySelector('svg')).toBeNull();
  });

  it('calls onSelect exactly once when clicked', () => {
    const { button, onSelect } = render('midnight-violet');

    expect(onSelect).not.toHaveBeenCalled();

    act(() => {
      button.click();
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
