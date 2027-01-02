import { describe, expect, it } from 'vitest';
import type { StickyNoteColor } from '@knowledge-vault/shared';
import {
  EXPORT_PALETTE,
  NODE_COLOR_PALETTE,
  POPOVER_NOTE_COLORS,
  ROOT_NODE_COLOR,
  getNodeBoxClasses,
  getNodeColorTheme,
  getNodeTextClasses,
} from './treeNodeTheme';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

describe('treeNodeTheme palettes', () => {
  it('defines NODE_COLOR_PALETTE entries with non-empty classes and valid hex shades', () => {
    expect(NODE_COLOR_PALETTE.length).toBe(10);

    for (const theme of NODE_COLOR_PALETTE) {
      expect(theme.box.trim()).not.toBe('');
      expect(theme.completedBox.trim()).not.toBe('');
      expect(theme.selectedRing.trim()).not.toBe('');
      expect(theme.pill.trim()).not.toBe('');
      expect(theme.edge).toMatch(HEX_COLOR);
      expect(theme.minimap).toMatch(HEX_COLOR);

      expect(theme.shades.lightBg).toMatch(HEX_COLOR);
      expect(theme.shades.lightBorder).toMatch(HEX_COLOR);
      expect(theme.shades.lightText).toMatch(HEX_COLOR);
      expect(theme.shades.darkBg).toMatch(HEX_COLOR);
      expect(theme.shades.darkBorder).toMatch(HEX_COLOR);
      expect(theme.shades.darkText).toMatch(HEX_COLOR);
      expect(theme.shades.accent).toMatch(HEX_COLOR);
    }
  });

  it('defines ROOT_NODE_COLOR with non-empty classes and valid hex shades', () => {
    expect(ROOT_NODE_COLOR.box.trim()).not.toBe('');
    expect(ROOT_NODE_COLOR.completedBox.trim()).not.toBe('');
    expect(ROOT_NODE_COLOR.selectedRing.trim()).not.toBe('');
    expect(ROOT_NODE_COLOR.pill.trim()).not.toBe('');
    expect(ROOT_NODE_COLOR.edge).toMatch(HEX_COLOR);
    expect(ROOT_NODE_COLOR.minimap).toMatch(HEX_COLOR);

    for (const shade of Object.values(ROOT_NODE_COLOR.shades)) {
      expect(shade).toMatch(HEX_COLOR);
    }
  });

  it('derives EXPORT_PALETTE directly from NODE_COLOR_PALETTE in order', () => {
    expect(EXPORT_PALETTE).toHaveLength(NODE_COLOR_PALETTE.length);

    NODE_COLOR_PALETTE.forEach((theme, index) => {
      expect(EXPORT_PALETTE[index]).toEqual({
        lBg: theme.shades.lightBg,
        lBd: theme.shades.lightBorder,
        lTx: theme.shades.lightText,
        dBg: theme.shades.darkBg,
        dBd: theme.shades.darkBorder,
        dTx: theme.shades.darkText,
        edge: theme.edge,
      });
    });
  });

  it('maps POPOVER_NOTE_COLORS to every StickyNoteColor variant with non-empty classes', () => {
    const expectedColors: StickyNoteColor[] = ['yellow', 'green', 'blue', 'pink', 'purple'];
    expect(Object.keys(POPOVER_NOTE_COLORS).sort()).toEqual([...expectedColors].sort());

    for (const color of expectedColors) {
      expect(POPOVER_NOTE_COLORS[color].trim()).not.toBe('');
    }
  });
});

describe('getNodeColorTheme', () => {
  it('always returns ROOT_NODE_COLOR for depth 0', () => {
    expect(getNodeColorTheme(0, 0)).toBe(ROOT_NODE_COLOR);
    expect(getNodeColorTheme(0, 5)).toBe(ROOT_NODE_COLOR);
    expect(getNodeColorTheme(0, -3)).toBe(ROOT_NODE_COLOR);
  });

  it('maps deeper levels to NODE_COLOR_PALETTE and wraps positive and negative indices', () => {
    const len = NODE_COLOR_PALETTE.length;
    expect(getNodeColorTheme(1, 0)).toBe(NODE_COLOR_PALETTE[0]);
    expect(getNodeColorTheme(2, 3)).toBe(NODE_COLOR_PALETTE[3]);
    expect(getNodeColorTheme(4, len + 2)).toBe(NODE_COLOR_PALETTE[2]);
    expect(getNodeColorTheme(3, len * 3 + 7)).toBe(NODE_COLOR_PALETTE[7]);
    expect(getNodeColorTheme(2, -4)).toBe(NODE_COLOR_PALETTE[4]);
  });
});

describe('getNodeBoxClasses and getNodeTextClasses', () => {
  it('applies completed, selection, and depth sizing classes', () => {
    const rootDefault = getNodeBoxClasses(0, 0, false, false);
    expect(rootDefault).toContain(ROOT_NODE_COLOR.box);
    expect(rootDefault).toContain('hover:brightness-95');
    expect(rootDefault).toContain('w-[180px]');

    const theme = NODE_COLOR_PALETTE[1];
    const depth1SelectedCompleted = getNodeBoxClasses(1, 1, true, true);
    expect(depth1SelectedCompleted).toContain(theme.completedBox);
    expect(depth1SelectedCompleted).toContain(theme.selectedRing);
    expect(depth1SelectedCompleted).toContain('w-[205px]');

    const depth2 = getNodeBoxClasses(2, 11, false, false);
    expect(depth2).toContain(theme.box);
    expect(depth2).toContain('w-[195px]');

    const depthDeep = getNodeBoxClasses(5, 11, false, false);
    expect(depthDeep).toContain(theme.box);
    expect(depthDeep).toContain('w-[184px]');
  });

  it('returns depth-specific typography classes for depths 0, 1, 2, and 3+', () => {
    expect(getNodeTextClasses(0)).toContain('text-lg');
    expect(getNodeTextClasses(1)).toContain('text-sm');
    expect(getNodeTextClasses(2)).toContain('text-xs');
    expect(getNodeTextClasses(3)).toContain('text-[11px]');
    expect(getNodeTextClasses(6)).toBe(getNodeTextClasses(3));
  });
});
