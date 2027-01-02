// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadFileList } from './UploadFileList';

describe('UploadFileList', () => {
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

  it('renders nothing when the file list is empty', () => {
    act(() => {
      root.render(<UploadFileList files={[]} onRemove={vi.fn()} />);
    });
    expect(container.innerHTML).toBe('');
  });

  it('renders file count, names, badges, and formatted sizes', () => {
    const files = [
      new File([new Uint8Array(2048)], 'lecture.pdf', { type: 'application/pdf' }),
      new File([new Uint8Array(512)], 'summary.md', { type: 'text/markdown' }),
    ];
    act(() => {
      root.render(<UploadFileList files={files} onRemove={vi.fn()} />);
    });

    expect(container.textContent).toContain('Selected files (2)');
    expect(container.textContent).toContain('lecture.pdf');
    expect(container.textContent).toContain('PDF');
    expect(container.textContent).toContain('2.0 KB');
    expect(container.textContent).toContain('summary.md');
    expect(container.textContent).toContain('MD');
  });

  it('calls onRemove with the clicked file index', () => {
    const onRemove = vi.fn();
    const files = [
      new File(['a'], 'first.pdf'),
      new File(['b'], 'second.txt'),
    ];
    act(() => {
      root.render(<UploadFileList files={files} onRemove={onRemove} />);
    });

    const removeSecond = container.querySelector(
      'button[aria-label="Remove second.txt"]',
    ) as HTMLButtonElement;
    act(() => {
      removeSecond.click();
    });

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});
