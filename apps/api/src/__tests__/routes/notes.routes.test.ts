import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedSampleFolder } from '../helpers/seedVault.js';
import { buildTestApp, withTestServer } from '../helpers/testServer.js';
import { useTempWorkspace, type TempWorkspace } from '../helpers/tempWorkspace.js';

describe('notes routes', () => {
  let ws: TempWorkspace;

  beforeEach(() => {
    vi.resetModules();
    ws = useTempWorkspace('knault-notes-route-');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    ws.restore();
  });

  it('returns 404 for missing folder, node, or note resources', async () => {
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
      const missingFolderRes = await fetch(
        `${baseUrl}/api/folders/does-not-exist/nodes/node-1/make-notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ style: 'direct' }),
        },
      );
      expect(missingFolderRes.status).toBe(404);

      const missingNodeRes = await fetch(
        `${baseUrl}/api/folders/${folder.id}/nodes/missing-node/make-notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ style: 'direct' }),
        },
      );
      expect(missingNodeRes.status).toBe(404);

      const missingDownloadRes = await fetch(`${baseUrl}/api/notes/nope/download`);
      expect(missingDownloadRes.status).toBe(404);

      const missingDeleteRes = await fetch(`${baseUrl}/api/notes/nope`, { method: 'DELETE' });
      expect(missingDeleteRes.status).toBe(404);
    });
  });

  it('creates a direct offline note without calling external AI APIs', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { createNotesRouter } = await import('../../modules/notes/routes.js');
    const { VaultStore } = await import('../../modules/graph/vaultStore.js');
    const { PageStore } = await import('../../modules/graph/pageStore.js');
    const { CreatedNoteStore } = await import('../../modules/notes/noteStore.js');
    const { RagSystem } = await import('../../rag/pipeline.js');

    const vaultStore = new VaultStore();
    const pageStore = new PageStore();
    const noteStore = new CreatedNoteStore();
    const ragSystem = new RagSystem({
      mode: 'local',
      geminiApiKey: 'AIzaShouldNotBeCalled',
      groqApiKey: '',
    });
    const { folder } = seedSampleFolder(vaultStore, pageStore);

    const app = buildTestApp(createNotesRouter(vaultStore, pageStore, ragSystem, noteStore));

    await withTestServer(app, async (baseUrl) => {
      const res = await fetch(
        `${baseUrl}/api/folders/${folder.id}/nodes/node-scheduling/make-notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ style: 'direct' }),
        },
      );

      expect(res.status).toBe(201);
      const data = (await res.json()) as {
        note: { id: string; filename: string; source: string; markdown: string; style: string };
        aiError?: string;
      };
      expect(data.aiError).toBeUndefined();
      expect(data.note.style).toBe('direct');
      expect(data.note.source).toBe('document-structured');
      expect(data.note.filename).toBe('process-scheduling.md');
      expect(data.note.markdown).toContain('CPU scheduling chooses which ready process executes next.');

      // Only our local loopback request ran — no external Gemini/Groq requests
      const calledUrls = fetchSpy.mock.calls.map((c) => String(c[0]));
      expect(calledUrls.every((u) => u.startsWith(baseUrl))).toBe(true);
    });

    fetchSpy.mockRestore();
  });
});
