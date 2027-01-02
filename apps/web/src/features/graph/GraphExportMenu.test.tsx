// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeGraph } from '@knowledge-vault/shared';
import { GraphExportMenu } from './GraphExportMenu';

describe('GraphExportMenu', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onClose = vi.fn();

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

  function render(isOpen: boolean) {
    act(() => {
      root.render(
        <GraphExportMenu
          graph={{} as KnowledgeGraph}
          flowNodes={[]}
          flowEdges={[]}
          isOpen={isOpen}
          onToggle={vi.fn()}
          onClose={onClose}
        />,
      );
    });
  }

  /** Presses a key on the last button and returns whether preventDefault was called. */
  function press(key: string) {
    const button = Array.from(container.querySelectorAll('button')).at(-1)!;
    button.focus();
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    act(() => {
      button.dispatchEvent(event);
    });
    return event.defaultPrevented;
  }

  it('closes on Escape when open and returns focus to the export button', () => {
    render(true);
    expect(press('Enter')).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    expect(press('Escape')).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Download graph');
  });

  it('does nothing on Escape when closed', () => {
    render(false);
    expect(press('Escape')).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does nothing on Escape while a modal is open', () => {
    render(true);
    const modal = document.createElement('div');
    modal.setAttribute('aria-modal', 'true');
    document.body.appendChild(modal);
    try {
      expect(press('Escape')).toBe(false);
    } finally {
      modal.remove();
    }
    expect(onClose).not.toHaveBeenCalled();
  });
});
