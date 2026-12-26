import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedSampleFolder } from '../helpers/seedVault.js';
import { buildTestApp, withTestServer } from '../helpers/testServer.js';
import { useTempWorkspace, type TempWorkspace } from '../helpers/tempWorkspace.js';

describe('notes lifecycle integration flow', () => {
  let ws: TempWorkspace;

  beforeEach(() => {
    vi.resetModules();
    ws = useTempWorkspace('knault-notes-e2e-');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    ws.restore();
  });

  it('generates, lists, downloads, deletes, and confirms 404 after deletion', async () => {
    const { createNotesRouter } = await import('../../modules/notes/routes.js');
    const { VaultStore } = await import('../../modules/graph/vaultStore.js');
    const { PageStore } = await import('../../modules/graph/pageStore.js');
    const { CreatedNoteStore } = await import('../../modules/notes/noteStore.js');
    const { RagSystem } = await import('../../rag/pipeline.js');

    const vaultStore = new VaultStore();
    const pageStore = new PageStore();
    const noteStore = new CreatedNoteStore();
    const ragSystem = new RagSystem({ mode: 'local', geminiApiKey: '', groqApiKey: '' });
    const { folder } = seedSampleFolder(vaultStore, pageStore);

    const app = buildTestApp(createNotesRouter(vaultStore, pageStore, ragSystem, noteStore));

    await withTestServer(app, async (baseUrl) => {
      // 1. Create note
      const createRes = await fetch(
        `${baseUrl}/api/folders/${folder.id}/nodes/node-deadlocks/make-notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ style: 'direct', customPrompt: 'Keep concise' }),
        },
      );
      expect(createRes.status).toBe(201);
      const { note } = (await createRes.json()) as {
        note: { id: string; filename: string; nodeLabel: string };
      };
      expect(note.nodeLabel).toBe('Deadlocks');
      expect(note.filename).toBe('deadlocks.md');

      // 2. List notes
      const listRes = await fetch(`${baseUrl}/api/notes`);
      expect(listRes.status).toBe(200);
      const listed = (await listRes.json()) as { notes: Array<{ id: string }> };
      expect(listed.notes.map((n) => n.id)).toEqual([note.id]);

      // 3. Download note
      const downloadRes = await fetch(`${baseUrl}/api/notes/${note.id}/download`);
      expect(downloadRes.status).toBe(200);
      expect(downloadRes.headers.get('content-disposition')).toBe(
        'attachment; filename="deadlocks.md"',
      );
      const markdown = await downloadRes.text();
      expect(markdown).toContain('# Deadlocks');
      expect(markdown).toContain('wait cyclically for resources');

      // 4. Delete note
      const deleteRes = await fetch(`${baseUrl}/api/notes/${note.id}`, { method: 'DELETE' });
      expect(deleteRes.status).toBe(200);
      expect(await deleteRes.json()).toEqual({ deleted: true });

      // 5. Confirm persistence and 404 after deletion
      const afterList = (await (await fetch(`${baseUrl}/api/notes`)).json()) as {
        notes: unknown[];
      };
      expect(afterList.notes).toEqual([]);

      const afterDownload = await fetch(`${baseUrl}/api/notes/${note.id}/download`);
      expect(afterDownload.status).toBe(404);
    });
  });
});
