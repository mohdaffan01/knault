import type { StickyNoteColor } from '@knowledge-vault/shared';

export const STICKY_NOTE_STYLES: Record<
  StickyNoteColor,
  { card: string; swatch: string; label: string }
> = {
  yellow: {
    card: 'bg-amber-100/95 dark:bg-amber-300/15 border-amber-300/80 dark:border-amber-400/35 text-amber-950 dark:text-amber-100',
    swatch: 'bg-amber-400',
    label: 'Yellow',
  },
  green: {
    card: 'bg-emerald-100/90 dark:bg-emerald-400/15 border-emerald-300/80 dark:border-emerald-400/35 text-emerald-950 dark:text-emerald-100',
    swatch: 'bg-emerald-400',
    label: 'Green',
  },
  blue: {
    card: 'bg-sky-100/90 dark:bg-sky-400/15 border-sky-300/80 dark:border-sky-400/35 text-sky-950 dark:text-sky-100',
    swatch: 'bg-sky-400',
    label: 'Blue',
  },
  pink: {
    card: 'bg-pink-100/90 dark:bg-pink-400/15 border-pink-300/80 dark:border-pink-400/35 text-pink-950 dark:text-pink-100',
    swatch: 'bg-pink-400',
    label: 'Pink',
  },
  purple: {
    card: 'bg-purple-100/90 dark:bg-purple-400/15 border-purple-300/80 dark:border-purple-400/35 text-purple-950 dark:text-purple-100',
    swatch: 'bg-purple-400',
    label: 'Purple',
  },
};

export const STICKY_COLOR_ORDER: StickyNoteColor[] = [
  'yellow',
  'green',
  'blue',
  'pink',
  'purple',
];

export function formatStickyNoteTime(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}
