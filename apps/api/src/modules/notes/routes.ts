import { Router } from 'express';
import type { Request, Response } from 'express';
import type { NoteStyle } from '@knowledge-vault/shared';
import type { RagSystem } from '../../rag/index.js';
import { buildNodeContentResponse } from '../graph/contentService.js';
import type { PageStore } from '../graph/pageStore.js';
import type { VaultStore } from '../graph/vaultStore.js';
import { generateMarkdownNote } from './noteGenerator.js';
import type { CreatedNoteStore } from './noteStore.js';

const VALID_NOTE_STYLES = new Set<NoteStyle>([
  'short',
  'medium',
  'detailed',
  'direct',
]);
const MAX_CUSTOM_PROMPT_LENGTH = 2000;

export function createNotesRouter(
  vaultStore: VaultStore,
  pageStore: PageStore,
  ragSystem: RagSystem,
  createdNoteStore: CreatedNoteStore,
): Router {
  const router = Router();

  router.get('/notes', (_req: Request, res: Response) => {
    res.json({ notes: createdNoteStore.listAll() });
  });

  router.post(
    '/folders/:folderId/nodes/:nodeId/make-notes',
    async (req: Request, res: Response) => {
      const folderId = String(req.params.folderId);
      const nodeId = String(req.params.nodeId);

      const folder = vaultStore.getFolder(folderId);
      const graph = vaultStore.getGraph(folderId);
      if (!folder || !graph) {
        res.status(404).json({ error: 'Folder or graph not found.' });
        return;
      }

      const node = graph.nodes.find((n) => n.id === nodeId);
      if (!node) {
        res.status(404).json({ error: 'Node not found.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      if (
        body.style !== undefined &&
        (typeof body.style !== 'string' ||
          !VALID_NOTE_STYLES.has(body.style as NoteStyle))
      ) {
        res.status(400).json({ error: 'Invalid note style.' });
        return;
      }
      if (
        body.customPrompt !== undefined &&
        typeof body.customPrompt !== 'string'
      ) {
        res.status(400).json({ error: 'customPrompt must be a string.' });
        return;
      }

      const style = body.style as NoteStyle | undefined;
      const customPrompt =
        typeof body.customPrompt === 'string' ? body.customPrompt : undefined;
      if (customPrompt && customPrompt.trim().length > MAX_CUSTOM_PROMPT_LENGTH) {
        res.status(400).json({
          error: `customPrompt must be at most ${MAX_CUSTOM_PROMPT_LENGTH} characters.`,
        });
        return;
      }

      const content = buildNodeContentResponse(node, graph.nodes, folder, pageStore);
      const { note, aiError } = await generateMarkdownNote({
        folder,
        node,
        content,
        style,
        customPrompt,
        geminiApiKey: ragSystem.activeApiKey || undefined,
        geminiModel: ragSystem.activeModel,
        ollamaBaseUrl: ragSystem.activeBaseUrl,
        provider: ragSystem.activeProvider,
      });

      if (ragSystem.aiEnabled && style !== 'direct') {
        ragSystem.recordAiResult(ragSystem.activeProvider, aiError);
      }

      createdNoteStore.upsert(note);
      res.status(201).json({ note, aiError });
    },
  );

  router.get('/notes/:noteId/download', (req: Request, res: Response) => {
    const noteId = String(req.params.noteId);
    const note = createdNoteStore.getById(noteId);
    if (!note) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    const safeFilename =
      note.filename
        .replace(/[\r\n"\\/:*?<>|]+/g, '-')
        .replace(/^\.+/, '')
        .trim() || 'notes.md';

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFilename}"`,
    );
    res.send(note.markdown);
  });

  router.delete('/notes/:noteId', (req: Request, res: Response) => {
    const noteId = String(req.params.noteId);
    const deleted = createdNoteStore.remove(noteId);
    if (!deleted) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  return router;
}
