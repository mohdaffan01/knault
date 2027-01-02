import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type {
  GeneratedNote,
  KnowledgeGraph,
  NoteStyle,
  SubjectFolder,
} from '@knowledge-vault/shared';
import type { ThemeMode } from '../components/Navbar';
import {
  createFolder,
  deleteCreatedNote,
  deleteDocumentApi,
  deleteFolderApi,
  fetchApiKeyStatus,
  fetchCreatedNotes,
  fetchFolderGraph,
  fetchFolders,
  makeNodeNotes,
  triggerMarkdownDownload,
  uploadDocumentsToFolder,
} from '../lib/api';

const THEME_STORAGE_KEY = 'knowledge-vault-theme';
const SIDEBAR_MIN_WIDTH = 180;
const SIDEBAR_MAX_WIDTH = 420;
const SIDEBAR_COLLAPSE_THRESHOLD = 110;

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (
      saved === 'light' ||
      saved === 'midnight-violet' ||
      saved === 'lavender-light'
    ) {
      return saved;
    }
    return 'dark';
  } catch {
    return 'dark';
  }
}

export function useVaultState(isAuthenticated = true) {
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [activeSection, setActiveSection] = useState<'notes' | 'created-notes'>('notes');
  const [folders, setFolders] = useState<SubjectFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [activeGraph, setActiveGraph] = useState<KnowledgeGraph | null>(null);
  const [createdNotes, setCreatedNotes] = useState<GeneratedNote[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTargetFolderId, setUploadTargetFolderId] = useState<string | null>(
    null,
  );
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const isResizingSidebar = useRef(false);

  const [statusBanner, setStatusBanner] = useState<{
    type: 'info' | 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);
  const [processingFolders, setProcessingFolders] = useState<
    Record<string, { startedAt: number; estimatedSec: number }>
  >({});
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const isQuotaError = (msg?: string) =>
    Boolean(
      msg &&
        /\b429\b|quota|rate limit|resource_exhausted|quota exceeded|rate limit exceeded|tokens per day|\btpd\b|\brpd\b/i.test(
          msg,
        ),
    );

  useEffect(() => {
    const root = document.documentElement;
    const isDark = theme === 'dark' || theme === 'midnight-violet';
    root.classList.toggle('dark', isDark);
    root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const desktop = (
      window as {
        knaultDesktop?: { setTitleBarTheme?: (t: 'light' | 'dark') => void };
      }
    ).knaultDesktop;
    desktop?.setTitleBarTheme?.(isDark ? 'dark' : 'light');
  }, [theme]);

  const [prevIsAuthenticated, setPrevIsAuthenticated] = useState(isAuthenticated);
  if (prevIsAuthenticated !== isAuthenticated) {
    setPrevIsAuthenticated(isAuthenticated);
    if (!isAuthenticated) {
      setFolders([]);
      setSelectedFolderId(null);
      setActiveGraph(null);
      setCreatedNotes([]);
      setSelectedNoteId(null);
      setActiveSection('notes');
      setIsUploadOpen(false);
      setUploadTargetFolderId(null);
      setStatusBanner(null);
      setProcessingFolders({});
      setQuotaExceeded(false);
    }
  }

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    const isDesktop = Boolean(
      (window as { knaultDesktop?: { isDesktop?: boolean } }).knaultDesktop
        ?.isDesktop,
    );
    const maxAttempts = isDesktop ? 18 : 2;

    const loadInitialData = async () => {
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (cancelled) return;
        try {
          const [loadedFolders, loadedNotes] = await Promise.all([
            fetchFolders(),
            fetchCreatedNotes().catch(() => []),
          ]);
          if (cancelled) return;
          setFolders(loadedFolders);
          setCreatedNotes(loadedNotes);
          setStatusBanner(null);
          fetchApiKeyStatus()
            .then((st) => {
              if (!cancelled) setQuotaExceeded(Boolean(st.quotaExceeded));
            })
            .catch(() => {});
          return;
        } catch {
          if (attempt < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, 350));
          }
        }
      }

      if (!cancelled) {
        setStatusBanner({
          type: 'warning',
          message: isDesktop
            ? 'Local workspace engine is still starting or unavailable. Please restart knault.'
            : 'Backend API not reachable at http://localhost:5000. Run "pnpm dev:api" to extract PDFs & store chunks.',
        });
      }
    };

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleStartSidebarResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    isResizingSidebar.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (e: PointerEvent) => {
      if (!isResizingSidebar.current) return;
      if (e.clientX < SIDEBAR_COLLAPSE_THRESHOLD) {
        setSidebarCollapsed(true);
        return;
      }
      setSidebarCollapsed(false);
      setSidebarWidth(
        Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, e.clientX)),
      );
    };

    const cleanup = () => {
      isResizingSidebar.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const totalFiles = useMemo(
    () => folders.reduce((sum, folder) => sum + folder.documents.length, 0),
    [folders],
  );

  const activeFolderName = useMemo(
    () => folders.find((f) => f.id === selectedFolderId)?.name ?? null,
    [folders, selectedFolderId],
  );

  const handleToggleTheme = () => {
    setTheme((prev) =>
      prev === 'light' || prev === 'lavender-light' ? 'dark' : 'light',
    );
  };

  const handleOpenUpload = (folderId: string | null = null) => {
    setUploadTargetFolderId(folderId);
    setIsUploadOpen(true);
  };

  const handleUpload = async ({
    folderId,
    newFolderName,
    newFolderDescription,
    files,
  }: {
    folderId: string | null;
    newFolderName: string;
    newFolderDescription: string;
    files: File[];
  }) => {
    setStatusBanner({
      type: 'info',
      message: `Processing ${files.length} PDF(s): Extracting text, chunking, embedding, storing vectors, and building topic tree...`,
    });

    let activeTargetId: string | null = null;
    try {
      let targetId = folderId;
      if (!targetId) {
        const created = await createFolder({
          name: newFolderName,
          description: newFolderDescription || undefined,
        });
        targetId = created.id;
        setFolders((prev) => [created, ...prev]);
      }

      activeTargetId = targetId;
      const totalMb =
        files.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024);
      const estimatedSec = Math.max(
        10,
        Math.min(180, Math.round(10 + files.length * 8 + totalMb * 12)),
      );
      setProcessingFolders((prev) => ({
        ...prev,
        [targetId]: { startedAt: Date.now(), estimatedSec },
      }));

      const response = await uploadDocumentsToFolder(targetId, files);

      setFolders((prev) =>
        prev.map((folder) =>
          folder.id === response.folder.id ? response.folder : folder,
        ),
      );
      setSelectedFolderId(response.folder.id);
      setActiveGraph(null);

      const failedUploads = response.results.filter((r) => Boolean(r.error));
      const chromaIssues = response.results.filter(
        (r) => !r.error && !r.storedInChroma,
      );
      const aiIssues = response.results.filter((r) => r.aiError);
      const usedAi = response.results.some((r) => r.graphSource === 'gemini');

      if (failedUploads.length > 0) {
        const firstErr = failedUploads[0].error ?? 'Unknown extraction error.';
        const hitQuota = aiIssues.some((r) => isQuotaError(r.aiError ?? ''));
        if (hitQuota) setQuotaExceeded(true);
        setStatusBanner({
          type: 'error',
          message:
            failedUploads.length === response.results.length
              ? `Upload failed: ${firstErr}`
              : `${failedUploads.length} file(s) failed to process: ${firstErr}`,
        });
      } else if (aiIssues.length > 0) {
        const errMsg = aiIssues[0].aiError ?? '';
        const hitQuota = isQuotaError(errMsg);
        if (hitQuota) setQuotaExceeded(true);
        setStatusBanner({
          type: hitQuota ? 'error' : 'warning',
          message: hitQuota
            ? 'API quota / rate limit reached! Graph built with heading parser fallback. Open Settings → API Key to switch provider or update your key.'
            : `Graph built with heading parser fallback (AI error: ${errMsg}).`,
        });
      } else if (chromaIssues.length > 0) {
        setStatusBanner({
          type: 'warning',
          message:
            'Topic tree graph built! Vector store could not save chunks — check your VECTOR_STORE settings.',
        });
      } else {
        if (usedAi) setQuotaExceeded(false);
        setStatusBanner({
          type: 'success',
          message: `Done! Chunks stored and ${usedAi ? 'AI' : 'heading-wise'} topic tree built for "${response.folder.name}".`,
        });
      }
    } catch (error) {
      setStatusBanner({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Upload failed. Make sure "pnpm dev:api" is running.',
      });
    } finally {
      if (activeTargetId) {
        const doneId = activeTargetId;
        setProcessingFolders((prev) => {
          const next = { ...prev };
          delete next[doneId];
          return next;
        });
      }
    }
  };

  const handleOpenGraph = async (folderId: string) => {
    try {
      const graph = await fetchFolderGraph(folderId);
      setActiveSection('notes');
      setActiveGraph(graph);
      setSelectedFolderId(folderId);
    } catch (error) {
      setStatusBanner({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Failed to load graph.',
      });
    }
  };

  const handleDeleteDocument = async (folderId: string, documentId: string) => {
    try {
      const updatedFolder = await deleteDocumentApi(folderId, documentId);
      setFolders((prev) =>
        prev.map((f) => (f.id === folderId ? updatedFolder : f)),
      );
      if (activeGraph?.folderId === folderId) {
        setActiveGraph(await fetchFolderGraph(folderId));
      }
    } catch (error) {
      setStatusBanner({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Failed to delete document.',
      });
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await deleteFolderApi(folderId);
      setFolders((prev) => prev.filter((folder) => folder.id !== folderId));
      if (selectedFolderId === folderId) {
        setSelectedFolderId(null);
        setActiveGraph(null);
      }
    } catch (error) {
      setStatusBanner({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Failed to delete folder.',
      });
    }
  };

  const handleMakeNotes = async (
    folderId: string,
    nodeId: string,
    options: { style: NoteStyle; customPrompt?: string },
  ) => {
    const { note, aiError } = await makeNodeNotes(folderId, nodeId, options);
    if (aiError && isQuotaError(aiError)) {
      setQuotaExceeded(true);
      setStatusBanner({
        type: 'error',
        message:
          'API quota / rate limit reached! Notes generated with offline fallback. Open Settings → API Key to switch provider or update your key.',
      });
    } else if (aiError) {
      setStatusBanner({
        type: 'warning',
        message: `Notes generated with offline fallback (AI error: ${aiError}).`,
      });
    } else if (note.source === 'gemini') {
      setQuotaExceeded(false);
    }
    setCreatedNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id)]);
    // Auto-download the generated .md file immediately
    triggerMarkdownDownload(note.filename, note.markdown);
    return note;
  };

  const handleDeleteCreatedNote = async (noteId: string) => {
    try {
      await deleteCreatedNote(noteId);
      setCreatedNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (selectedNoteId === noteId) {
        setSelectedNoteId(null);
      }
    } catch (error) {
      setStatusBanner({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Failed to delete note.',
      });
    }
  };

  const handleOpenCreatedNotes = (noteId: string | null = null) => {
    setActiveGraph(null);
    setActiveSection('created-notes');
    setSelectedNoteId(noteId);
  };

  return {
    theme,
    setTheme,
    activeSection,
    setActiveSection,
    folders,
    selectedFolderId,
    setSelectedFolderId,
    activeGraph,
    setActiveGraph,
    createdNotes,
    selectedNoteId,
    setSelectedNoteId,
    isUploadOpen,
    setIsUploadOpen,
    uploadTargetFolderId,
    sidebarWidth,
    sidebarCollapsed,
    setSidebarCollapsed,
    statusBanner,
    setStatusBanner,
    processingFolders,
    quotaExceeded,
    setQuotaExceeded,
    totalFiles,
    activeFolderName,
    handleStartSidebarResize,
    handleToggleTheme,
    handleOpenUpload,
    handleUpload,
    handleOpenGraph,
    handleDeleteDocument,
    handleDeleteFolder,
    handleMakeNotes,
    handleDeleteCreatedNote,
    handleOpenCreatedNotes,
  };
}

export type VaultState = ReturnType<typeof useVaultState>;
