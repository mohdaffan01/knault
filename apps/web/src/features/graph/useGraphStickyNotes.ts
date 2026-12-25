import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StickyNote, StickyNoteColor } from '@knowledge-vault/shared';
import {
  createStickyNote,
  deleteStickyNote,
  fetchFolderNotes,
  updateStickyNote,
} from '../../lib/api';

export function useGraphStickyNotes(
  folderId: string,
  selectedNodeId: string | null,
  onOpenStickyTab: (nodeId: string) => void,
) {
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([]);
  const [openNotePopoverNodeId, setOpenNotePopoverNodeId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFolderNotes(folderId)
      .then((notes) => {
        if (!cancelled) setStickyNotes(notes);
      })
      .catch(() => {
        if (!cancelled) setStickyNotes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [folderId]);

  const notesByNode = useMemo(() => {
    const map = new Map<string, StickyNote[]>();
    for (const note of stickyNotes) {
      const list = map.get(note.nodeId) ?? [];
      list.push(note);
      map.set(note.nodeId, list);
    }
    return map;
  }, [stickyNotes]);

  const selectedNodeNotes = useMemo(
    () =>
      selectedNodeId ? stickyNotes.filter((n) => n.nodeId === selectedNodeId) : [],
    [stickyNotes, selectedNodeId],
  );

  const toggleNotePopover = useCallback(
    (nodeId: string) => {
      onOpenStickyTab(nodeId);
      setOpenNotePopoverNodeId((prev) => (prev === nodeId ? null : nodeId));
    },
    [onOpenStickyTab],
  );

  const closeNotePopover = useCallback(() => {
    setOpenNotePopoverNodeId(null);
  }, []);

  const createNote = async (content: string, color: StickyNoteColor) => {
    if (!selectedNodeId) return;
    const note = await createStickyNote(folderId, selectedNodeId, content, color);
    setStickyNotes((prev) => [note, ...prev]);
  };

  const updateNote = async (
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ) => {
    const updated = await updateStickyNote(folderId, noteId, patch);
    setStickyNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
  };

  const deleteNote = async (noteId: string) => {
    await deleteStickyNote(folderId, noteId);
    setStickyNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  return {
    notesByNode,
    selectedNodeNotes,
    openNotePopoverNodeId,
    toggleNotePopover,
    closeNotePopover,
    createNote,
    updateNote,
    deleteNote,
  };
}
