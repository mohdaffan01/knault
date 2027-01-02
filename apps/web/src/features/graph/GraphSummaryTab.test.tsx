// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeNode } from '@knowledge-vault/shared';
import { GraphSummaryTab } from './GraphSummaryTab';

const NODE_WITH_DATA: KnowledgeNode = {
  id: 'node-1',
  parentNodeId: null,
  label: 'Algorithms',
  type: 'subject',
  level: 0,
  summary: 'A summary of the document.',
  keywords: ['graphs', 'trees'],
  references: [
    { pageNumber: 3, snippet: 'Dijkstra uses a priority queue.' },
    { pageNumber: 12, snippet: 'B-trees keep keys sorted.' },
  ],
};

const NODE_EMPTY: KnowledgeNode = {
  id: 'node-2',
  parentNodeId: null,
  label: 'Empty',
  type: 'concept',
  level: 1,
  summary: '',
  keywords: [],
  references: [],
};

describe('GraphSummaryTab', () => {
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

  function render(node: KnowledgeNode, onOpenPage = vi.fn()) {
    act(() => {
      root.render(<GraphSummaryTab node={node} onOpenPage={onOpenPage} />);
    });
  }

  it('renders the summary text', () => {
    render(NODE_WITH_DATA);

    expect(container.textContent).toContain('Document-Only Summary');
    expect(container.textContent).toContain('A summary of the document.');
  });

  it('renders keyword chips', () => {
    render(NODE_WITH_DATA);

    expect(container.textContent).toContain('Keywords');
    const chips = Array.from(container.querySelectorAll('span')).filter((s) =>
      ['graphs', 'trees'].includes(s.textContent?.trim() ?? ''),
    );
    expect(chips).toHaveLength(2);
  });

  it('renders only the summary when keywords and references are empty', () => {
    render(NODE_EMPTY);

    expect(container.textContent).toContain('Document-Only Summary');
    // No fallback copy is rendered; the summary paragraph stays present but empty.
    expect(container.querySelector('p')?.textContent).toBe('');
  });

  it('renders references as buttons with page numbers and snippets', () => {
    render(NODE_WITH_DATA);

    expect(container.textContent).toContain('PDF Page References');
    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons).toHaveLength(2);
    expect(buttons[0].textContent).toContain('Page 3');
    expect(buttons[0].textContent).toContain('Dijkstra uses a priority queue.');
  });

  it('calls onOpenPage with the page number when a reference is clicked', () => {
    const onOpenPage = vi.fn();
    render(NODE_WITH_DATA, onOpenPage);

    const buttons = Array.from(container.querySelectorAll('button'));
    act(() => {
      buttons[1].click();
    });

    expect(onOpenPage).toHaveBeenCalledTimes(1);
    expect(onOpenPage).toHaveBeenCalledWith(12);
  });

  it('does not render keyword or references sections when empty', () => {
    render(NODE_EMPTY);

    expect(container.textContent).not.toContain('Keywords');
    expect(container.textContent).not.toContain('PDF Page References');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});
