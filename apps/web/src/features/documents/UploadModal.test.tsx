// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { UploadModal } from './UploadModal';

function setValue(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function addFilesToInput(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', {
    value: files,
    configurable: true,
  });
  input.dispatchEvent(new Event('change', { bubbles: true }));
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

const FOLDERS: SubjectFolder[] = [
  {
    id: 'folder-os',
    name: 'Operating Systems',
    createdAt: '2026-01-01T00:00:00.000Z',
    documents: [],
  },
  {
    id: 'folder-dbms',
    name: 'DBMS',
    createdAt: '2026-01-02T00:00:00.000Z',
    documents: [],
  },
];

describe('UploadModal', () => {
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

  it('renders nothing when closed and defaults to new folder mode when no folders exist', () => {
    act(() => {
      root.render(
        <UploadModal
          isOpen={false}
          folders={[]}
          onClose={vi.fn()}
          onUpload={vi.fn()}
        />,
      );
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();

    act(() => {
      root.render(
        <UploadModal
          isOpen={true}
          folders={[]}
          onClose={vi.fn()}
          onUpload={vi.fn()}
        />,
      );
    });

    expect(container.querySelector('#new-folder-name')).not.toBeNull();
    expect(findButton(container, 'Add to Folder').disabled).toBe(true);
  });

  it('creates a new folder upload payload with trimmed name/description and valid files', () => {
    const onUpload = vi.fn();
    const onClose = vi.fn();
    const pdf = new File([new Uint8Array(64)], 'unit-1.pdf', { type: 'application/pdf' });

    act(() => {
      root.render(
        <UploadModal
          isOpen={true}
          folders={FOLDERS}
          onClose={onClose}
          onUpload={onUpload}
        />,
      );
    });

    act(() => {
      findButton(container, '+ New Folder').click();
    });

    const nameInput = container.querySelector<HTMLInputElement>('#new-folder-name')!;
    const descInput = container.querySelector<HTMLInputElement>('#new-folder-desc')!;
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    act(() => {
      setValue(nameInput, '  Computer Networks  ');
      setValue(descInput, '  TCP/IP slides  ');
      addFilesToInput(fileInput, [pdf]);
    });

    const submitBtn = findButton(container, 'Add 1 PDF to Folder');
    expect(submitBtn.disabled).toBe(false);

    act(() => {
      submitBtn.click();
    });

    expect(onUpload).toHaveBeenCalledTimes(1);
    expect(onUpload).toHaveBeenCalledWith({
      folderId: null,
      newFolderName: 'Computer Networks',
      newFolderDescription: 'TCP/IP slides',
      files: [pdf],
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows error for unsupported files, honors initialFolderId, and disables submit after removal', () => {
    const onUpload = vi.fn();
    const onClose = vi.fn();
    const badFile = new File([new Uint8Array(10)], 'diagram.png', { type: 'image/png' });
    const mdFile = new File([new Uint8Array(32)], 'notes.md', { type: 'text/markdown' });

    act(() => {
      root.render(
        <UploadModal
          isOpen={true}
          folders={FOLDERS}
          initialFolderId="folder-dbms"
          onClose={onClose}
          onUpload={onUpload}
        />,
      );
    });

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    act(() => {
      addFilesToInput(fileInput, [badFile, mdFile]);
    });

    expect(container.textContent).toContain('Skipped 1 unsupported file(s)');

    const submitBtn = findButton(container, 'Add 1 PDF to Folder');
    expect(submitBtn.disabled).toBe(false);

    act(() => {
      container
        .querySelector<HTMLButtonElement>('button[aria-label="Remove notes.md"]')!
        .click();
    });
    expect(findButton(container, 'Add to Folder').disabled).toBe(true);

    act(() => {
      addFilesToInput(fileInput, [mdFile]);
    });
    act(() => {
      findButton(container, 'Add 1 PDF to Folder').click();
    });

    expect(onUpload).toHaveBeenCalledWith({
      folderId: 'folder-dbms',
      newFolderName: '',
      newFolderDescription: '',
      files: [mdFile],
    });
  });

  it('closes when pressing Escape', () => {
    const onClose = vi.fn();

    act(() => {
      root.render(
        <UploadModal
          isOpen={true}
          folders={FOLDERS}
          onClose={onClose}
          onUpload={vi.fn()}
        />,
      );
    });

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
