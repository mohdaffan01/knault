// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StickyNote } from '@knowledge-vault/shared';
import { StickyNoteCard } from './StickyNoteCard';
import { STICKY_NOTE_STYLES, formatStickyNoteTime } from './stickyNoteStyles';

function setValue(el: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function makeNote(overrides: Partial<StickyNote> = {}): StickyNote {
  return {
    id: 'note-1',
    folderId: 'folder-1',
    nodeId: 'node-1',
    content: 'Review Dijkstra priority queue',
    color: 'blue',
    createdAt: '2026-06-15T10:00:00.000Z',
    updatedAt: '2026-06-15T12:00:00.000Z',
    ...overrides,
  };
}

describe('StickyNoteCard', () => {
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

  it('renders note content, formatted timestamp, and color styling', () => {
    const note = makeNote({ color: 'blue' });
    act(() => {
      root.render(
        <StickyNoteCard
          note={note}
          onUpdate={vi.fn(async () => {})}
          onDelete={vi.fn(async () => {})}
        />,
      );
    });

    const card = container.firstElementChild as HTMLDivElement;
    expect(card.className).toContain(STICKY_NOTE_STYLES.blue.card);
    expect(container.textContent).toContain(note.content);
    expect(container.textContent).toContain(formatStickyNoteTime(note.updatedAt));

    const activeSwatch = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Change note color to Blue"]',
    );
    expect(activeSwatch?.className).toContain('ring-1');
  });

  it('enters edit mode, disables save for blank drafts, and saves trimmed edits via onUpdate', async () => {
    const note = makeNote();
    const onUpdate = vi.fn(async () => {});

    act(() => {
      root.render(
        <StickyNoteCard
          note={note}
          onUpdate={onUpdate}
          onDelete={vi.fn(async () => {})}
        />,
      );
    });

    const editBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Edit',
    )!;
    act(() => {
      editBtn.click();
    });

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!;
    const saveBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Save',
    )!;
    expect(textarea.value).toBe(note.content);

    act(() => {
      setValue(textarea, '   \n  ');
    });
    expect(saveBtn.disabled).toBe(true);

    act(() => {
      setValue(textarea, '  Updated note content  ');
    });
    expect(saveBtn.disabled).toBe(false);

    await act(async () => {
      saveBtn.click();
      await Promise.resolve();
    });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith('note-1', { content: 'Updated note content' });
    expect(container.querySelector('textarea')).toBeNull();
  });

  it('cancels editing without calling onUpdate', () => {
    const note = makeNote();
    const onUpdate = vi.fn(async () => {});

    act(() => {
      root.render(
        <StickyNoteCard
          note={note}
          onUpdate={onUpdate}
          onDelete={vi.fn(async () => {})}
        />,
      );
    });

    const editBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Edit',
    )!;
    act(() => {
      editBtn.click();
    });

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!;
    act(() => {
      setValue(textarea, 'Discard me');
    });

    const cancelBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Cancel',
    )!;
    act(() => {
      cancelBtn.click();
    });

    expect(onUpdate).not.toHaveBeenCalled();
    expect(container.querySelector('textarea')).toBeNull();
    expect(container.textContent).toContain(note.content);
  });

  it('triggers onUpdate when changing color and onDelete when clicking Delete', async () => {
    const note = makeNote({ color: 'yellow' });
    const onUpdate = vi.fn(async () => {});
    const onDelete = vi.fn(async () => {});

    act(() => {
      root.render(<StickyNoteCard note={note} onUpdate={onUpdate} onDelete={onDelete} />);
    });

    const pinkSwatch = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Change note color to Pink"]',
    )!;
    await act(async () => {
      pinkSwatch.click();
      await Promise.resolve();
    });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith('note-1', { color: 'pink' });

    const deleteBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Delete',
    )!;
    await act(async () => {
      deleteBtn.click();
      await Promise.resolve();
    });

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith('note-1');
  });
});
