// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GeneratedNote, SubjectFolder } from '@knowledge-vault/shared';
import * as api from '../lib/api';
import { useVaultState } from './useVaultState';

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return {
    ...actual,
    fetchFolders: vi.fn(),
    fetchCreatedNotes: vi.fn(),
    fetchApiKeyStatus: vi.fn(),
  };
});

const mockedFetchFolders = vi.mocked(api.fetchFolders);
const mockedFetchCreatedNotes = vi.mocked(api.fetchCreatedNotes);
const mockedFetchApiKeyStatus = vi.mocked(api.fetchApiKeyStatus);

const sampleFolder: SubjectFolder = {
  id: 'folder-1',
  name: 'Algorithms',
  createdAt: '2026-01-01',
  documents: [],
};

const sampleNote: GeneratedNote = {
  id: 'note-1',
  folderId: 'folder-1',
  folderName: 'Algorithms',
  nodeId: 'node-1',
  nodeLabel: 'Sorting',
  title: 'Sorting Notes',
  style: 'medium',
  filename: 'sorting.md',
  markdown: '# Sorting',
  source: 'document-structured',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

describe('useVaultState', () => {
  let container: HTMLDivElement;
  let root: Root;
  let latest: ReturnType<typeof useVaultState>;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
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

  function Harness({ isAuthenticated }: { isAuthenticated: boolean }) {
    latest = useVaultState(isAuthenticated);
    return null;
  }

  async function renderHarness(isAuthenticated: boolean) {
    await act(async () => {
      root.render(<Harness isAuthenticated={isAuthenticated} />);
    });
  }

  it('does not fire vault API fetches while unauthenticated', async () => {
    await renderHarness(false);

    expect(mockedFetchFolders).not.toHaveBeenCalled();
    expect(mockedFetchCreatedNotes).not.toHaveBeenCalled();
    expect(mockedFetchApiKeyStatus).not.toHaveBeenCalled();
    expect(latest.folders).toEqual([]);
    expect(latest.createdNotes).toEqual([]);
  });

  it('fetches initial data when authenticated and clears all vault state on logout', async () => {
    mockedFetchFolders.mockResolvedValueOnce([sampleFolder]);
    mockedFetchCreatedNotes.mockResolvedValueOnce([sampleNote]);
    mockedFetchApiKeyStatus.mockResolvedValueOnce({
      provider: 'gemini',
      hasKey: true,
      maskedKey: 'AIza...1234',
      source: 'user',
      model: 'gemini-3.5-flash-lite',
      quotaExceeded: true,
      quotaMessage: 'Rate limit exceeded',
      gemini: {
        hasKey: true,
        maskedKey: 'AIza...1234',
        source: 'user',
        model: 'gemini-3.5-flash-lite',
        quotaExceeded: true,
        quotaMessage: 'Rate limit exceeded',
      },
      groq: {
        hasKey: false,
        maskedKey: '',
        source: 'none',
        model: 'openai/gpt-oss-120b',
        quotaExceeded: false,
        quotaMessage: null,
      },
      openai: { hasKey: false, maskedKey: '', source: 'none', model: '' },
      openrouter: { hasKey: false, maskedKey: '', source: 'none', model: '' },
      anthropic: { hasKey: false, maskedKey: '', source: 'none', model: '' },
      ollama: { hasKey: false, maskedKey: '', source: 'none', model: '' },
    });

    await renderHarness(true);

    expect(mockedFetchFolders).toHaveBeenCalledTimes(1);
    expect(mockedFetchCreatedNotes).toHaveBeenCalledTimes(1);
    expect(mockedFetchApiKeyStatus).toHaveBeenCalledTimes(1);
    expect(latest.folders).toEqual([sampleFolder]);
    expect(latest.createdNotes).toEqual([sampleNote]);
    expect(latest.quotaExceeded).toBe(true);

    act(() => {
      latest.setSelectedFolderId('folder-1');
      latest.setSelectedNoteId('note-1');
      latest.setActiveSection('created-notes');
      latest.setActiveGraph({
        folderId: 'folder-1',
        folderName: 'Algorithms',
        nodes: [],
        edges: [],
        totalPages: 0,
      });
      latest.setStatusBanner({ type: 'info', message: 'Loaded' });
      latest.handleOpenUpload('folder-1');
    });

    // Simulate logout
    await renderHarness(false);

    expect(latest.folders).toEqual([]);
    expect(latest.createdNotes).toEqual([]);
    expect(latest.selectedFolderId).toBeNull();
    expect(latest.selectedNoteId).toBeNull();
    expect(latest.activeGraph).toBeNull();
    expect(latest.activeSection).toBe('notes');
    expect(latest.isUploadOpen).toBe(false);
    expect(latest.uploadTargetFolderId).toBeNull();
    expect(latest.statusBanner).toBeNull();
    expect(latest.processingFolders).toEqual({});
    expect(latest.quotaExceeded).toBe(false);
  });

  it('restores Lavender Light as a light theme and switches back cleanly', async () => {
    const setTitleBarTheme = vi.fn();
    vi.stubGlobal('knaultDesktop', { setTitleBarTheme });
    window.localStorage.setItem('knowledge-vault-theme', 'lavender-light');
    const html = document.documentElement;

    await renderHarness(false);

    expect(latest.theme).toBe('lavender-light');
    expect(html.dataset.theme).toBe('lavender-light');
    expect(html.classList.contains('dark')).toBe(false);
    expect(setTitleBarTheme).toHaveBeenLastCalledWith('light');

    act(() => {
      latest.handleToggleTheme();
    });
    expect(latest.theme).toBe('dark');
    expect(html.classList.contains('dark')).toBe(true);

    act(() => {
      latest.setTheme('light');
    });
    expect(html.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('knowledge-vault-theme')).toBe('light');
    vi.unstubAllGlobals();
  });
});
