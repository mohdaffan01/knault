// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { FolderTableRow } from './FolderTableRow';

function makeFolder(docCount: number, description?: string): SubjectFolder {
  return {
    id: 'folder-1',
    name: 'Distributed Systems',
    description,
    createdAt: '2026-01-15T10:00:00Z',
    documents: Array.from({ length: docCount }, (_, i) => ({
      id: `doc-${i}`,
      folderId: 'folder-1',
      name: `file-${i}.pdf`,
      size: 1024,
      status: 'ready',
      uploadedAt: '2026-01-15T10:00:00Z',
    })),
  };
}

describe('FolderTableRow', () => {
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

  it('renders folder details and triggers onSelect on click or Enter', () => {
    const onSelect = vi.fn();
    const onOpenGraph = vi.fn();

    act(() => {
      root.render(
        <FolderTableRow
          folder={makeFolder(2, 'Consensus & Raft')}
          now={10000}
          onSelect={onSelect}
          onOpenGraph={onOpenGraph}
        />,
      );
    });

    expect(container.textContent).toContain('Distributed Systems');
    expect(container.textContent).toContain('Consensus & Raft');
    expect(container.textContent).toContain('2 Files');

    const row = container.querySelector('[role="button"]') as HTMLDivElement;
    act(() => {
      row.click();
      row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledWith('folder-1');

    const graphBtn = container.querySelector('button') as HTMLButtonElement;
    expect(graphBtn.disabled).toBe(false);
    act(() => {
      graphBtn.click();
    });
    expect(onOpenGraph).toHaveBeenCalledTimes(1);
    expect(onOpenGraph).toHaveBeenCalledWith('folder-1');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('disables the Graph button when folder has no files and shows processing countdown', () => {
    act(() => {
      root.render(
        <FolderTableRow
          folder={makeFolder(0)}
          processing={{ startedAt: 0, estimatedSec: 30 }}
          now={10000}
          onSelect={vi.fn()}
          onOpenGraph={vi.fn()}
        />,
      );
    });

    const graphBtn = container.querySelector('button') as HTMLButtonElement;
    expect(graphBtn.disabled).toBe(true);
    expect(container.textContent).toContain('0 Files');
    expect(container.textContent).toContain('0:10');
    expect(container.textContent).toContain('~20s left');
  });

  it('shows Finalizing when elapsed time exceeds estimatedSec', () => {
    act(() => {
      root.render(
        <FolderTableRow
          folder={makeFolder(1)}
          processing={{ startedAt: 0, estimatedSec: 15 }}
          now={20000}
          onSelect={vi.fn()}
          onOpenGraph={vi.fn()}
        />,
      );
    });

    expect(container.textContent).toContain('1 File');
    expect(container.textContent).toContain('Finalizing');
  });
});
