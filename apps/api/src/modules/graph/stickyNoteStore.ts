import fs from 'node:fs';
import path from 'node:path';
import { readJsonFileSafe, writeJsonFileAtomic } from '../../lib/jsonFile.js';
import type { StickyNote, StickyNoteColor } from '@knowledge-vault/shared';

const NOTES_FILE = path.resolve(process.cwd(), 'data', 'sticky-notes.json');
const VALID_COLORS = new Set<StickyNoteColor>([
  'yellow',
  'green',
  'blue',
  'pink',
  'purple',
]);

function normalizeColor(color?: string): StickyNoteColor {
  if (color && VALID_COLORS.has(color as StickyNoteColor)) {
    return color as StickyNoteColor;
  }
  return 'yellow';
}

/**
 * Local JSON-backed persistence for per-node sticky notes, keyed by folderId.
 */
export class StickyNoteStore {
  private notesByFolder: Record<string, StickyNote[]>;

  constructor() {
    this.notesByFolder = this.load();
  }

  private load(): Record<string, StickyNote[]> {
    const parsed = readJsonFileSafe<unknown>(NOTES_FILE, {}, 'StickyNoteStore');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, StickyNote[]>)
      : {};
  }

  private save(nextState: Record<string, StickyNote[]> = this.notesByFolder): void {
    writeJsonFileAtomic(NOTES_FILE, nextState, true);
  }

  listByFolder(folderId: string): StickyNote[] {
    return Object.hasOwn(this.notesByFolder, folderId)
      ? this.notesByFolder[folderId].map((n) => ({ ...n }))
      : [];
  }

  create(input: {
    folderId: string;
    nodeId: string;
    content: string;
    color?: StickyNoteColor;
  }): StickyNote {
    const now = new Date().toISOString();
    const note: StickyNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      folderId: input.folderId,
      nodeId: input.nodeId,
      content: input.content.trim(),
      color: normalizeColor(input.color),
      createdAt: now,
      updatedAt: now,
    };

    const existing = Object.hasOwn(this.notesByFolder, input.folderId)
      ? this.notesByFolder[input.folderId]
      : [];
    const nextState = {
      ...this.notesByFolder,
      [input.folderId]: [note, ...existing],
    };
    this.save(nextState);
    this.notesByFolder = nextState;
    return { ...note };
  }

  update(
    folderId: string,
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ): StickyNote | null {
    if (!Object.hasOwn(this.notesByFolder, folderId)) return null;
    const list = this.notesByFolder[folderId];
    const index = list.findIndex((n) => n.id === noteId);
    if (index === -1) return null;

    const current = list[index];
    const updated: StickyNote = {
      ...current,
      content: typeof patch.content === 'string' ? patch.content.trim() : current.content,
      color: patch.color ? normalizeColor(patch.color) : current.color,
      updatedAt: new Date().toISOString(),
    };
    const nextList = [...list];
    nextList[index] = updated;
    const nextState = {
      ...this.notesByFolder,
      [folderId]: nextList,
    };
    this.save(nextState);
    this.notesByFolder = nextState;
    return { ...updated };
  }

  remove(folderId: string, noteId: string): boolean {
    if (!Object.hasOwn(this.notesByFolder, folderId)) return false;
    const list = this.notesByFolder[folderId];

    const next = list.filter((n) => n.id !== noteId);
    if (next.length === list.length) return false;

    const nextState = {
      ...this.notesByFolder,
      [folderId]: next,
    };
    this.save(nextState);
    this.notesByFolder = nextState;
    return true;
  }

  deleteByFolder(folderId: string): void {
    if (!Object.hasOwn(this.notesByFolder, folderId)) return;
    const nextState = { ...this.notesByFolder };
    delete nextState[folderId];
    this.save(nextState);
    this.notesByFolder = nextState;
  }
}
