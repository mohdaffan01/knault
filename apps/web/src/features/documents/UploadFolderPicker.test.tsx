// @vitest-environment jsdom
import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubjectFolder, VaultDocument } from '@knowledge-vault/shared';
import { UploadFolderPicker } from './UploadFolderPicker';

function setValue(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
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

function makeDoc(id: string, folderId: string): VaultDocument {
  return {
    id,
    folderId,
    name: `${id}.pdf`,
    size: 1024,
    status: 'ready',
    uploadedAt: '2026-01-01T00:00:00.000Z',
  };
}

const FOLDERS: SubjectFolder[] = [
  {
    id: 'folder-empty',
    name: 'Algorithms',
    createdAt: '2026-01-01T00:00:00.000Z',
    documents: [],
  },
  {
    id: 'folder-one',
    name: 'Operating Systems',
    createdAt: '2026-01-02T00:00:00.000Z',
    documents: [makeDoc('doc-1', 'folder-one')],
  },
  {
    id: 'folder-two',
    name: 'DBMS',
    createdAt: '2026-01-03T00:00:00.000Z',
    documents: [makeDoc('doc-2', 'folder-two'), makeDoc('doc-3', 'folder-two')],
  },
];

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

  function renderPicker(overrides: Partial<ComponentProps<typeof UploadFolderPicker>> = {}) {
    const props: ComponentProps<typeof UploadFolderPicker> = {
      folders: FOLDERS,
      mode: 'existing',
      selectedFolderId: 'folder-one',
      newFolderName: '',
      newFolderDescription: '',
      onModeChange: vi.fn(),
      onSelectFolder: vi.fn(),
      onNewFolderNameChange: vi.fn(),
      onNewFolderDescriptionChange: vi.fn(),
      ...overrides,
    };
    act(() => {
      root.render(<UploadFolderPicker {...props} />);
    });
    return props;
  }

  it('hides the mode toggle and renders new-folder inputs when no folders exist', () => {
    renderPicker({ folders: [], mode: 'existing' });

    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.querySelector('#new-folder-name')).not.toBeNull();
    expect(container.querySelector('#new-folder-desc')).not.toBeNull();
  });

  it('renders folder cards with singular/plural PDF counts and active selection styling', () => {
    renderPicker({ selectedFolderId: 'folder-one' });

    const emptyCard = findButton(container, 'Algorithms');
    const oneCard = findButton(container, 'Operating Systems');
    const twoCard = findButton(container, 'DBMS');

    expect(emptyCard.textContent).toContain('0 PDFs');
    expect(oneCard.textContent).toContain('1 PDF');
    expect(oneCard.textContent).not.toContain('1 PDFs');
    expect(twoCard.textContent).toContain('2 PDFs');

    expect(oneCard.className).toContain('border-indigo-500');
    expect(emptyCard.className).not.toContain('border-indigo-500');
    expect(twoCard.className).not.toContain('border-indigo-500');
    expect(container.querySelector('#new-folder-name')).toBeNull();
  });

  it('calls onSelectFolder with the clicked folder id', () => {
    const props = renderPicker({ selectedFolderId: 'folder-one' });

    act(() => {
      findButton(container, 'DBMS').click();
    });

    expect(props.onSelectFolder).toHaveBeenCalledTimes(1);
    expect(props.onSelectFolder).toHaveBeenCalledWith('folder-two');
  });

  it('highlights the active mode button and calls onModeChange when toggled', () => {
    const existingProps = renderPicker({ mode: 'existing' });
    expect(findButton(container, 'Existing Folder').className).toContain('bg-white');
    expect(findButton(container, '+ New Folder').className).not.toContain('bg-white');

    act(() => {
      findButton(container, '+ New Folder').click();
    });
    expect(existingProps.onModeChange).toHaveBeenCalledTimes(1);
    expect(existingProps.onModeChange).toHaveBeenCalledWith('new');

    const newProps = renderPicker({ mode: 'new' });
    expect(findButton(container, '+ New Folder').className).toContain('bg-white');
    expect(findButton(container, 'Existing Folder').className).not.toContain('bg-white');

    act(() => {
      findButton(container, 'Existing Folder').click();
    });
    expect(newProps.onModeChange).toHaveBeenCalledTimes(1);
    expect(newProps.onModeChange).toHaveBeenCalledWith('existing');
  });

  it('renders controlled new-folder inputs and hides folder cards in new mode', () => {
    renderPicker({
      mode: 'new',
      newFolderName: 'Computer Networks',
      newFolderDescription: 'Semester 4 slides',
    });

    expect(container.querySelector('#new-folder-name')).not.toBeNull();
    expect(container.querySelector<HTMLInputElement>('#new-folder-name')?.value).toBe('Computer Networks');
    expect(container.querySelector<HTMLInputElement>('#new-folder-desc')?.value).toBe('Semester 4 slides');
    expect(container.textContent).not.toContain('Operating Systems');
  });

  it('forwards name and description input changes to callbacks', () => {
    const props = renderPicker({ mode: 'new' });
    const nameInput = container.querySelector<HTMLInputElement>('#new-folder-name')!;
    const descInput = container.querySelector<HTMLInputElement>('#new-folder-desc')!;

    act(() => {
      setValue(nameInput, 'Compilers');
      setValue(descInput, 'Lexing and parsing notes');
    });

    expect(props.onNewFolderNameChange).toHaveBeenCalledTimes(1);
    expect(props.onNewFolderNameChange).toHaveBeenCalledWith('Compilers');
    expect(props.onNewFolderDescriptionChange).toHaveBeenCalledTimes(1);
    expect(props.onNewFolderDescriptionChange).toHaveBeenCalledWith('Lexing and parsing notes');
  });
});

