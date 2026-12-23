import fs from 'node:fs';
import path from 'node:path';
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
    try {
      if (!fs.existsSync(NOTES_FILE)) return {};
      const parsed = JSON.parse(fs.readFileSync(NOTES_FILE, 'utf-8'));
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(NOTES_FILE), { recursive: true });
    fs.writeFileSync(NOTES_FILE, JSON.stringify(this.notesByFolder, null, 2), 'utf-8');
  }

  listByFolder(folderId: string): StickyNote[] {
    return this.notesByFolder[folderId] ?? [];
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

    const list = this.notesByFolder[input.folderId] ?? [];
    list.unshift(note);
    this.notesByFolder[input.folderId] = list;
    this.save();
    return note;
  }

  update(
    folderId: string,
    noteId: string,
    patch: { content?: string; color?: StickyNoteColor },
  ): StickyNote | null {
    const list = this.notesByFolder[folderId];
    if (!list) return null;

    const note = list.find((n) => n.id === noteId);
    if (!note) return null;

    if (typeof patch.content === 'string') {
      note.content = patch.content.trim();
    }
    if (patch.color) {
      note.color = normalizeColor(patch.color);
    }
    note.updatedAt = new Date().toISOString();
    this.save();
    return note;
  }

  remove(folderId: string, noteId: string): boolean {
    const list = this.notesByFolder[folderId];
    if (!list) return false;

    const next = list.filter((n) => n.id !== noteId);
    if (next.length === list.length) return false;

    this.notesByFolder[folderId] = next;
    this.save();
    return true;
  }

  deleteByFolder(folderId: string): void {
    if (this.notesByFolder[folderId]) {
      delete this.notesByFolder[folderId];
      this.save();
    }
  }
}
