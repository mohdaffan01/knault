// @vitest-environment jsdom
import { act, type FormEvent } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeGraph, KnowledgeNode } from '@knowledge-vault/shared';
import { searchRagChunks, type RagSearchMatch } from '../../lib/api';
import { useGraphSearch } from './useGraphSearch';

vi.mock('../../lib/api', () => ({ searchRagChunks: vi.fn() }));

const node: KnowledgeNode = {
  id: 'root', parentNodeId: null, type: 'subject', label: 'Trees',
  level: 0, summary: '', keywords: [], references: [],
};
const graph: KnowledgeGraph = {
  folderId: 'folder', folderName: 'Notes', edges: [],
  nodes: [
    node,
    { ...node, id: 'label', level: 1, parentNodeId: 'root' },
    { ...node, id: 'wide', label: 'Index', level: 1, pageRange: { start: 1, end: 5 } },
    { ...node, id: 'leaf', label: 'DFS', level: 2, parentNodeId: 'wide', pageRange: { start: 3, end: 3 } },
  ],
};
const match: RagSearchMatch = {
  id: 'hit', text: 'Traversal', distance: 0.1,
  metadata: {
    folderId: 'folder', documentId: 'doc', documentName: 'notes.pdf',
    pageNumber: 3, chunkIndex: 0, heading: 'DFS',
  },
};

describe('useGraphSearch', () => {
  const reveal = vi.fn();
  const api = vi.mocked(searchRagChunks);
  let root: Root;
  let search: ReturnType<typeof useGraphSearch>;

  function Harness() {
    search = useGraphSearch(graph, reveal);
    return null;
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    root = createRoot(document.createElement('div'));
    act(() => root.render(<Harness />));
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.resetAllMocks();
    vi.unstubAllGlobals();
  });

  async function submit(query: string) {
    act(() => search.setSearchQuery(query));
    const preventDefault = vi.fn();
    await act(() => search.handleSearch({ preventDefault } as unknown as FormEvent));
    expect(preventDefault).toHaveBeenCalledOnce();
  }

  it('trims the query and reveals text hits and the deepest matching page', async () => {
    api.mockResolvedValue([match]);
    await submit('  trees  ');
    expect(api).toHaveBeenCalledWith('trees', graph.folderId);
    expect(search.searchResults).toEqual([match]);
    expect(reveal).toHaveBeenCalledWith(new Set(['label', 'leaf']));
    expect(search.isSearching).toBe(false);
    expect(search.searchError).toBeNull();
  });

  it.each(['', '   '])('clears results without searching for "%s"', async (blank) => {
    api.mockResolvedValue([match]);
    await submit('trees');
    await submit(blank);
    expect(api).toHaveBeenCalledOnce();
    expect(search.searchResults).toBeNull();
    expect(search.isSearching).toBe(false);
  });

  it('reports errors and resets them on clear', async () => {
    api.mockRejectedValue(new Error('Offline'));
    await submit('trees');
    expect(search.searchError).toBe('Offline');
    expect(search.isSearching).toBe(false);
    expect(reveal).not.toHaveBeenCalled();
    await submit('');
    expect(search.searchError).toBeNull();
  });

  it('ignores a late response after clearing an in-flight search', async () => {
    let resolve!: (value: RagSearchMatch[]) => void;
    api.mockReturnValue(new Promise((done) => { resolve = done; }));
    act(() => search.setSearchQuery('trees'));
    let pending!: Promise<void>;
    act(() => { pending = search.handleSearch({ preventDefault: vi.fn() } as unknown as FormEvent); });
    expect(search.isSearching).toBe(true);
    await submit('');
    expect(search.isSearching).toBe(false);
    await act(async () => {
      resolve([match]);
      await pending;
    });
    expect(search.searchResults).toBeNull();
    expect(reveal).not.toHaveBeenCalled();
  });
});
