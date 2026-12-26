// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { StickyNoteComposer } from './StickyNoteComposer';

function setValue(el: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('StickyNoteComposer', () => {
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

  it('disables submit when empty or whitespace-only', () => {
    act(() => {
      root.render(<StickyNoteComposer onCreate={vi.fn(async () => {})} />);
    });

    const button = container.querySelector<HTMLButtonElement>('button[class*="bg-slate-900"]');
    const textarea = container.querySelector<HTMLTextAreaElement>('textarea');
    expect(button?.disabled).toBe(true);

    act(() => {
      setValue(textarea!, '   \n  ');
    });
    expect(button?.disabled).toBe(true);
  });

  it('submits trimmed content with the selected color and clears the draft', async () => {
    const onCreate = vi.fn(async () => {});

    act(() => {
      root.render(<StickyNoteComposer onCreate={onCreate} />);
    });

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!;
    const blueSwatch = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Blue sticky note"]',
    )!;
    const addBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('+ Add Note'),
    )!;

    act(() => {
      blueSwatch.click();
      setValue(textarea, '  Remember BFS complexity  ');
    });
    expect(addBtn.disabled).toBe(false);

    await act(async () => {
      addBtn.click();
      await Promise.resolve();
    });

    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onCreate).toHaveBeenCalledWith('Remember BFS complexity', 'blue');
    expect(textarea.value).toBe('');
  });

  it('saves on Ctrl+Enter and disables the button while saving', async () => {
    let resolveSave!: () => void;
    const onCreate = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        }),
    );

    act(() => {
      root.render(<StickyNoteComposer onCreate={onCreate} />);
    });

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!;

    act(() => {
      setValue(textarea, 'Quick shortcut note');
    });

    act(() => {
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }),
      );
    });

    expect(onCreate).toHaveBeenCalledWith('Quick shortcut note', 'yellow');
    const savingBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Saving…'),
    );
    expect(savingBtn?.disabled).toBe(true);

    await act(async () => {
      resolveSave();
      await Promise.resolve();
    });

    expect(textarea.value).toBe('');
  });
});
