// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ShortcutsTab } from './ShortcutsTab';

describe('ShortcutsTab', () => {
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

  function render() {
    act(() => {
      root.render(<ShortcutsTab />);
    });
  }

  it('renders the Shortcuts heading and description', () => {
    render();

    expect(container.textContent).toContain('Shortcuts');
    expect(container.textContent).toContain(
      'Keyboard shortcuts for navigating sidebars and common actions.',
    );
  });

  it('renders both category sections', () => {
    render();

    expect(container.textContent).toContain('Sidebars');
    expect(container.textContent).toContain('General');
  });

  it('renders shortcut labels and descriptions', () => {
    render();

    expect(container.textContent).toContain('Toggle left sidebar');
    expect(container.textContent).toContain('Show or hide the navigation vault sidebar.');
    expect(container.textContent).toContain('Close modal / popover');
    expect(container.textContent).toContain('Dismiss the currently open dialog or popover.');
  });

  it('renders key badges for each shortcut', () => {
    render();

    const kbd = Array.from(container.querySelectorAll('kbd'));
    // 2 sidebars + 3 general = 5 shortcuts; keys counts: 2+2+2+2+1 = 9
    expect(kbd.length).toBe(9);
    expect(kbd.map((k) => k.textContent)).toContain('Esc');
  });

  it('displays the modifier label Ctrl on non-mac platforms', () => {
    render();

    const kbd = Array.from(container.querySelectorAll('kbd'));
    const ctrlBadges = kbd.filter((k) => k.textContent === 'Ctrl');
    // 4 shortcuts use the modifier key
    expect(ctrlBadges.length).toBe(4);
  });

  it('renders the comma key as its own badge', () => {
    render();

    const kbd = Array.from(container.querySelectorAll('kbd')).map((k) =>
      k.textContent?.trim(),
    );
    expect(kbd).toContain(',');
  });
});
