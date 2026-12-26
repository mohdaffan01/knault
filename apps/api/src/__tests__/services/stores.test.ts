import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTempWorkspace, type TempWorkspace } from '../helpers/tempWorkspace.js';
import { seedSampleFolder } from '../helpers/seedVault.js';

describe('JSON-backed stores (isolated temp workspace)', () => {
  let ws: TempWorkspace;

  beforeEach(() => {
    vi.resetModules();
    ws = useTempWorkspace('knault-stores-');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    ws.restore();
  });

  it('persists folders, graphs, and cascades document deletion in VaultStore', async () => {
    const { VaultStore } = await import('../../modules/graph/vaultStore.js');
    const { PageStore } = await import('../../modules/graph/pageStore.js');

    const store = new VaultStore();
    const pageStore = new PageStore();
    const { folder, doc } = seedSampleFolder(store, pageStore);

    const reloaded = new VaultStore();
    const reloadedFolder = reloaded.getFolder(folder.id);
    expect(reloadedFolder?.name).toBe('Operating Systems');
    expect(reloadedFolder?.documents).toHaveLength(1);
    expect(reloaded.getGraph(folder.id)?.nodes).toHaveLength(3);

    expect(reloaded.deleteDocument(folder.id, 'missing')).toBe(false);
    expect(reloaded.deleteDocument(folder.id, doc.id)).toBe(true);
    expect(reloaded.getFolder(folder.id)?.documents).toHaveLength(0);
    // Subject root stays, document-specific nodes and edges are removed
    expect(reloaded.getGraph(folder.id)?.nodes).toHaveLength(1);
    expect(reloaded.getGraph(folder.id)?.edges).toHaveLength(0);
  });

  it('supports CRUD and folder cleanup in StickyNoteStore', async () => {
    const { StickyNoteStore } = await import('../../modules/graph/stickyNoteStore.js');
    const store = new StickyNoteStore();

    const created = store.create({
      folderId: 'f1',
      nodeId: 'n1',
      content: '  Revise Banker algorithm  ',
      color: 'blue',
    });
    expect(created.content).toBe('Revise Banker algorithm');
    expect(created.color).toBe('blue');

    const updated = store.update('f1', created.id, { content: ' Updated note ', color: 'pink' });
    expect(updated?.content).toBe('Updated note');
    expect(updated?.color).toBe('pink');

    const reloaded = new StickyNoteStore();
    expect(reloaded.listByFolder('f1')).toHaveLength(1);
    expect(reloaded.remove('f1', created.id)).toBe(true);
    expect(reloaded.remove('f1', created.id)).toBe(false);

    reloaded.create({ folderId: 'f1', nodeId: 'n2', content: 'Keep then wipe' });
    reloaded.deleteByFolder('f1');
    expect(reloaded.listByFolder('f1')).toEqual([]);
  });

  it('persists and removes generated notes in CreatedNoteStore', async () => {
    const { CreatedNoteStore } = await import('../../modules/notes/noteStore.js');
    const store = new CreatedNoteStore();

    store.upsert({
      id: 'md-1',
      folderId: 'f1',
      folderName: 'OS',
      nodeId: 'n1',
      nodeLabel: 'Scheduling',
      title: 'Scheduling',
      filename: 'scheduling.md',
      markdown: '# Scheduling',
      style: 'direct',
      source: 'document-structured',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const reloaded = new CreatedNoteStore();
    expect(reloaded.getById('md-1')?.filename).toBe('scheduling.md');
    expect(reloaded.listAll()).toHaveLength(1);

    reloaded.deleteByFolder('f1');
    expect(reloaded.listAll()).toEqual([]);
  });
});
