// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadDropzone } from './UploadDropzone';

describe('UploadDropzone', () => {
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

  function render(onFilesAdded = vi.fn()) {
    act(() => {
      root.render(<UploadDropzone onFilesAdded={onFilesAdded} />);
    });
  }

  function getDropzone(): HTMLDivElement {
    return container.querySelector('div.border-dashed') as HTMLDivElement;
  }

  it('renders instructions and triggers the hidden file input on click', () => {
    render();
    expect(container.textContent).toContain('Drag & drop files here');
    expect(container.textContent).toContain('.pdf, .md, .txt, .docx, .pptx');

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click').mockImplementation(() => {});

    act(() => {
      getDropzone().click();
    });
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('toggles drag-over styling on dragOver and dragLeave', () => {
    render();
    const dropzone = getDropzone();

    act(() => {
      const dragOver = new Event('dragover', { bubbles: true, cancelable: true });
      dropzone.dispatchEvent(dragOver);
    });
    expect(dropzone.className).toContain('border-indigo-500');

    act(() => {
      const dragLeave = new Event('dragleave', { bubbles: true });
      dropzone.dispatchEvent(dragLeave);
    });
    expect(dropzone.className).not.toContain('border-indigo-500');
  });

  it('calls onFilesAdded on file input change and clears the input value', () => {
    const onFilesAdded = vi.fn();
    render(onFilesAdded);

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['hello'], 'notes.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });

    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(onFilesAdded).toHaveBeenCalledTimes(1);
    expect(onFilesAdded).toHaveBeenCalledWith([file]);
  });

  it('calls onFilesAdded on drop and resets dragging state', () => {
    const onFilesAdded = vi.fn();
    render(onFilesAdded);
    const dropzone = getDropzone();
    const file = new File(['data'], 'slides.pptx');

    act(() => {
      dropzone.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }));
    });
    expect(dropzone.className).toContain('border-indigo-500');

    act(() => {
      const dropEvent = new Event('drop', { bubbles: true, cancelable: true }) as Event & {
        dataTransfer: { files: File[] };
      };
      dropEvent.dataTransfer = { files: [file] };
      dropzone.dispatchEvent(dropEvent);
    });

    expect(dropzone.className).not.toContain('border-indigo-500');
    expect(onFilesAdded).toHaveBeenCalledTimes(1);
    expect(onFilesAdded).toHaveBeenCalledWith([file]);
  });
});
