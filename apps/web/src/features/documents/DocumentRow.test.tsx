// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VaultDocument } from '@knowledge-vault/shared';
import { DocumentRow } from './DocumentRow';

const MOCK_DOC: VaultDocument = {
  id: 'doc-1',
  folderId: 'folder-1',
  name: 'test-file.pdf',
  size: 1024 * 512, // 512 KB
  pageCount: 10,
  chunkCount: 50,
  status: 'ready',
  uploadedAt: '2026-01-01T12:00:00.000Z',
};

describe('DocumentRow', () => {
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

  it('renders document details correctly', () => {
    act(() => {
      root.render(<DocumentRow doc={MOCK_DOC} onRequestDelete={vi.fn()} />);
    });

    expect(container.textContent).toContain('test-file.pdf');
    expect(container.textContent).toContain('512.0 KB');
    expect(container.textContent).toContain('10 pages');
    expect(container.textContent).toContain('50 chunks');
    expect(container.textContent).toContain('ready');

    // Check badge
    const badge = container.querySelector('.shrink-0.rounded-md');
    expect(badge?.textContent).toBe('PDF');
  });

  it('renders error message when present', () => {
    const errorDoc: VaultDocument = {
      ...MOCK_DOC,
      status: 'failed',
      errorMessage: 'Extraction failed',
    };

    act(() => {
      root.render(<DocumentRow doc={errorDoc} onRequestDelete={vi.fn()} />);
    });

    expect(container.textContent).toContain('failed');
    expect(container.textContent).toContain('Extraction failed');
  });

  it('invokes onRequestDelete when delete button is clicked', () => {
    const onRequestDelete = vi.fn();
    act(() => {
      root.render(<DocumentRow doc={MOCK_DOC} onRequestDelete={onRequestDelete} />);
    });

    const deleteBtn = container.querySelector('button[aria-label="Remove test-file.pdf"]');
    expect(deleteBtn).not.toBeNull();

    act(() => {
      (deleteBtn as HTMLButtonElement).click();
    });

    expect(onRequestDelete).toHaveBeenCalledTimes(1);
    expect(onRequestDelete).toHaveBeenCalledWith(MOCK_DOC);
  });
});
