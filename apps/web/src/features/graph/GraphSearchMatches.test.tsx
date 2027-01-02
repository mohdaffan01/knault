// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RagSearchMatch } from '../../lib/api';
import { GraphSearchMatches } from './GraphSearchMatches';

function makeMatch(
  id: string,
  documentName: string,
  pageNumber: number,
  text: string,
): RagSearchMatch {
  return {
    id,
    text,
    distance: 0.1,
    metadata: {
      folderId: 'folder-1',
      documentId: `doc-${id}`,
      documentName,
      pageNumber,
      chunkIndex: 0,
      heading: 'Heading',
    },
  };
}

const MATCHES = [
  makeMatch('match-1', 'algorithms.pdf', 3, 'Dijkstra uses a priority queue'),
  makeMatch('match-2', 'databases.pdf', 12, 'B-trees keep keys sorted'),
];

describe('GraphSearchMatches', () => {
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

  function render(results: RagSearchMatch[], onOpenPage = vi.fn(), onClear = vi.fn()) {
    act(() => {
      root.render(
        <GraphSearchMatches results={results} onClear={onClear} onOpenPage={onOpenPage} />,
      );
    });
  }

  // Match cards are the only buttons besides "Clear".
  function matchButtons() {
    return Array.from(container.querySelectorAll('button')).filter(
      (b) => b.textContent?.trim() !== 'Clear',
    );
  }

  it('renders a zero count and an empty message when there are no matches', () => {
    render([]);

    expect(container.querySelector('h3')?.textContent).toBe('Search Matches (0)');
    expect(container.textContent).toContain('No matching chunks found.');
    expect(matchButtons()).toHaveLength(0);
  });

  it('renders each match in order with its document name, page number and text', () => {
    render(MATCHES);

    expect(container.querySelector('h3')?.textContent).toBe('Search Matches (2)');
    expect(container.textContent).not.toContain('No matching chunks found.');

    const buttons = matchButtons();
    expect(buttons).toHaveLength(2);
    MATCHES.forEach((match, i) => {
      expect(buttons[i].querySelector('span.truncate')?.textContent).toBe(
        match.metadata.documentName,
      );
      expect(buttons[i].querySelector('span.shrink-0')?.textContent).toBe(
        `p. ${match.metadata.pageNumber}`,
      );
      expect(buttons[i].querySelector('p')?.textContent).toBe(match.text);
    });
  });

  it('calls onOpenPage with the page number of the clicked match', () => {
    const onOpenPage = vi.fn();
    const onClear = vi.fn();
    render(MATCHES, onOpenPage, onClear);

    act(() => {
      matchButtons()[1].click();
    });

    expect(onOpenPage).toHaveBeenCalledTimes(1);
    expect(onOpenPage).toHaveBeenCalledWith(12);
    expect(onClear).not.toHaveBeenCalled();
  });

  it('calls onClear when the Clear button is clicked', () => {
    const onOpenPage = vi.fn();
    const onClear = vi.fn();
    render(MATCHES, onOpenPage, onClear);

    const clearButton = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Clear',
    )!;
    act(() => {
      clearButton.click();
    });

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onOpenPage).not.toHaveBeenCalled();
  });
});
