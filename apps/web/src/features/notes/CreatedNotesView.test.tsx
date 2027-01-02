// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { GeneratedNote } from '@knowledge-vault/shared';
import { CreatedNotesView } from './CreatedNotesView';

it('combines title, folder and style search with folder selection and reset', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const notes: GeneratedNote[] = ['Maps', 'Maps', 'Books'].map((folderName, i) => ({
    id: String(i), folderName, folderId: folderName, nodeId: String(i), nodeLabel: 'Test',
    title: ['Atlas', 'Cities', 'Stories'][i], filename: 'note.md', markdown: '',
    style: i === 1 ? 'short' : 'detailed', source: 'gemini',
    createdAt: '2026-01-01', updatedAt: '2026-01-01',
  }));
  try {
    act(() => root.render(<CreatedNotesView notes={notes} selectedNoteId={null}
      onSelectNote={vi.fn()} onDeleteNote={vi.fn()} />));
    const input = host.querySelector('input')!;
    const select = host.querySelector('select')!;
    function search(value: string) {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
    expect(select.options).toHaveLength(3);
    search(' ATLAS ');
    expect(host.textContent).toContain('Atlas');
    expect(host.textContent).not.toContain('Cities');
    search('mApS');
    expect(host.querySelectorAll('[role="button"]')).toHaveLength(2);
    search('SHORT');
    expect(host.textContent).toContain('Cities');
    act(() => {
      select.value = 'Books';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(host.textContent).toContain('No notes match');
    act(() => host.querySelector('button')!.click());
    expect(host.querySelectorAll('[role="button"]')).toHaveLength(3);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});



it('copies the selected note markdown and shows success feedback', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', {
    clipboard: { writeText },
  });

  const host = document.createElement('div');
  const root = createRoot(host);

  const note: GeneratedNote = {
    id: 'note-1',
    folderName: 'Maps',
    folderId: 'Maps',
    nodeId: 'node-1',
    nodeLabel: 'Atlas',
    title: 'Atlas',
    filename: 'atlas.md',
    markdown: '# Atlas\n\n**Our planet**',
    style: 'detailed',
    source: 'gemini',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };

  try {
    act(() => {
      root.render(
        <CreatedNotesView
          notes={[note]}
          selectedNoteId={note.id}
          onSelectNote={vi.fn()}
          onDeleteNote={vi.fn()}
        />,
      );
    });

    const copyButton = Array.from(
      host.querySelectorAll('button'),
    ).find((button) =>
      button.textContent?.includes('Copy Markdown'),
    );

    expect(copyButton).toBeDefined();

    await act(async () => {
      copyButton!.click();
    });

    expect(writeText).toHaveBeenCalledWith(note.markdown);
    expect(host.textContent).toContain('Copied!');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});


it('shows error feedback when copying markdown fails', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const writeText = vi.fn().mockRejectedValue(
    new Error('Clipboard unavailable'),
  );

  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });

  const host = document.createElement('div');
  const root = createRoot(host);

  const note: GeneratedNote = {
    id: 'note-1',
    folderName: 'Maps',
    folderId: 'Maps',
    nodeId: 'node-1',
    nodeLabel: 'Atlas',
    title: 'Atlas',
    filename: 'atlas.md',
    markdown: '# Atlas',
    style: 'detailed',
    source: 'gemini',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  };

  try {
    act(() => {
      root.render(
        <CreatedNotesView
          notes={[note]}
          selectedNoteId={note.id}
          onSelectNote={vi.fn()}
          onDeleteNote={vi.fn()}
        />,
      );
    });

    const copyButton = Array.from(
      host.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('Copy Markdown'));

    expect(copyButton).toBeDefined();

    await act(async () => {
      copyButton!.click();
    });

    expect(writeText).toHaveBeenCalledWith(note.markdown);
    expect(host.textContent).toContain('Copy failed');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});