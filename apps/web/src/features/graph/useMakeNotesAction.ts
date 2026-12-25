import { useEffect, useState } from 'react';
import type { GeneratedNote, NoteStyle } from '@knowledge-vault/shared';

export function useMakeNotesAction(
  folderId: string,
  selectedNodeId: string | null,
  onMakeNotes: (
    folderId: string,
    nodeId: string,
    options: { style: NoteStyle; customPrompt?: string },
  ) => Promise<GeneratedNote>,
) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMakingNotes, setIsMakingNotes] = useState(false);
  const [createdNoteFeedback, setCreatedNoteFeedback] = useState<{
    noteId: string;
    filename: string;
  } | null>(null);
  const [makeNotesError, setMakeNotesError] = useState<string | null>(null);

  useEffect(() => {
    setCreatedNoteFeedback(null);
    setMakeNotesError(null);
  }, [selectedNodeId]);

  const confirmMakeNotes = async (options: { style: NoteStyle; customPrompt: string }) => {
    if (!selectedNodeId || isMakingNotes) return;
    setIsMakingNotes(true);
    setMakeNotesError(null);
    setCreatedNoteFeedback(null);
    try {
      const note = await onMakeNotes(folderId, selectedNodeId, options);
      setCreatedNoteFeedback({ noteId: note.id, filename: note.filename });
    } catch (err) {
      setMakeNotesError(err instanceof Error ? err.message : 'Failed to create notes.');
    } finally {
      setIsModalOpen(false);
      setIsMakingNotes(false);
    }
  };

  return {
    isModalOpen,
    setIsModalOpen,
    isMakingNotes,
    createdNoteFeedback,
    makeNotesError,
    confirmMakeNotes,
  };
}
