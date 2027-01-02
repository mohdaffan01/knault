// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubjectFolder } from '@knowledge-vault/shared';
import { UploadFolderPicker } from './UploadFolderPicker';

const folders: SubjectFolder[] = [
  {
    id: 'f-1',
    name: 'Operating Systems',
    createdAt: '2026-01-01',
    documents: [
      {
        id: 'd-1',
        folderId: 'f-1',
        name: 'ch1.pdf',
        size: 100,
        status: 'ready',
        uploadedAt: '2026-01-01',
      },
    ],
  },
  {
    id: 'f-2',
    name: 'DBMS',
    createdAt: '2026-01-02',
    documents: [],
  },
];

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('UploadFolderPicker', () => {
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

  it('lists existing folders and invokes onSelectFolder and onModeChange', () => {
    const onModeChange = vi.fn();
    const onSelectFolder = vi.fn();

    act(() => {
      root.render(
        <UploadFolderPicker
          folders={folders}
          mode="existing"
          selectedFolderId="f-1"
          newFolderName=""
          newFolderDescription=""
          onModeChange={onModeChange}
          onSelectFolder={onSelectFolder}
          onNewFolderNameChange={vi.fn()}
          onNewFolderDescriptionChange={vi.fn()}
        />,
      );
    });

    expect(container.textContent).toContain('Operating Systems');
    expect(container.textContent).toContain('1 PDF');
    expect(container.textContent).toContain('DBMS');
    expect(container.textContent).toContain('0 PDFs');

    const buttons = Array.from(container.querySelectorAll('button'));
    act(() => {
      buttons.find((b) => b.textContent?.includes('DBMS'))?.click();
      buttons.find((b) => b.textContent?.includes('+ New Folder'))?.click();
    });

    expect(onSelectFolder).toHaveBeenCalledWith('f-2');
    expect(onModeChange).toHaveBeenCalledWith('new');
  });

  it('renders new folder inputs when mode is new or no folders exist', () => {
    const onNewFolderNameChange = vi.fn();
    const onNewFolderDescriptionChange = vi.fn();

    act(() => {
      root.render(
        <UploadFolderPicker
          folders={[]}
          mode="new"
          selectedFolderId=""
          newFolderName=""
          newFolderDescription=""
          onModeChange={vi.fn()}
          onSelectFolder={vi.fn()}
          onNewFolderNameChange={onNewFolderNameChange}
          onNewFolderDescriptionChange={onNewFolderDescriptionChange}
        />,
      );
    });

    expect(container.textContent).not.toContain('Existing Folder');
    const nameInput = container.querySelector('#new-folder-name') as HTMLInputElement;
    const descInput = container.querySelector('#new-folder-desc') as HTMLInputElement;

    act(() => {
      setInputValue(nameInput, 'Networks');
      setInputValue(descInput, 'Unit 1 slides');
    });

    expect(onNewFolderNameChange).toHaveBeenCalledWith('Networks');
    expect(onNewFolderDescriptionChange).toHaveBeenCalledWith('Unit 1 slides');
  });
});
