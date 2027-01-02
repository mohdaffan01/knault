// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GRAPH_LEVEL_COLORS_STORAGE_KEY,
  buildCustomNodeShades,
  getDefaultLevelColor,
  getEffectiveExportPalette,
  getEffectiveNodeShades,
  getGraphLevelColors,
  normalizeHexColor,
  resetGraphLevelColors,
  resolveCustomNodeHex,
  setGraphLevelColor,
  subscribeGraphLevelColors,
} from './graphColorSettings';
import { NODE_COLOR_PALETTE, ROOT_NODE_COLOR } from './treeNodeTheme';

describe('graphColorSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetGraphLevelColors();
  });

  afterEach(() => {
    resetGraphLevelColors();
  });

  it('normalizes valid 3- and 6-digit hex colors and rejects invalid input', () => {
    expect(normalizeHexColor('#ABC')).toBe('#aabbcc');
    expect(normalizeHexColor('123456')).toBe('#123456');
    expect(normalizeHexColor(' #FF00AA ')).toBe('#ff00aa');
    expect(normalizeHexColor('not-a-color')).toBeNull();
    expect(normalizeHexColor('#12345')).toBeNull();
  });

  it('returns default palette colors when no overrides are set', () => {
    expect(getDefaultLevelColor(0)).toBe(ROOT_NODE_COLOR.edge);
    expect(getDefaultLevelColor(1)).toBe(NODE_COLOR_PALETTE[0].edge);
    expect(getGraphLevelColors()).toEqual({});
    expect(getEffectiveNodeShades(0, -1)).toEqual(ROOT_NODE_COLOR.shades);
    expect(getEffectiveNodeShades(1, 0)).toEqual(NODE_COLOR_PALETTE[0].shades);
  });

  it('persists custom colors in localStorage, notifies subscribers, and resets cleanly', () => {
    const listener = vi.fn();
    const unsub = subscribeGraphLevelColors(listener);

    expect(setGraphLevelColor(1, '#ff5500')).toBe(true);
    expect(setGraphLevelColor(5, '#3366ff')).toBe(true);
    expect(setGraphLevelColor(6, '#00cc88')).toBe(true);
    expect(setGraphLevelColor(7, '#112233')).toBe(false);
    expect(setGraphLevelColor(-1, '#112233')).toBe(false);
    expect(setGraphLevelColor(1, 'invalid')).toBe(false);

    expect(listener).toHaveBeenCalledTimes(3);
    expect(JSON.parse(window.localStorage.getItem(GRAPH_LEVEL_COLORS_STORAGE_KEY) ?? '{}')).toEqual({
      '1': '#ff5500',
      '5': '#3366ff',
      '6': '#00cc88',
    });

    expect(resolveCustomNodeHex(1, getGraphLevelColors())).toBe('#ff5500');
    expect(resolveCustomNodeHex(4, getGraphLevelColors())).toBeNull();
    expect(resolveCustomNodeHex(5, getGraphLevelColors())).toBe('#3366ff');
    expect(resolveCustomNodeHex(6, getGraphLevelColors())).toBe('#00cc88');
    expect(resolveCustomNodeHex(9, getGraphLevelColors())).toBe('#00cc88');
    expect(getEffectiveNodeShades(1, 0)).toEqual(buildCustomNodeShades('#ff5500'));

    const exportPalette = getEffectiveExportPalette(getGraphLevelColors());
    expect(exportPalette[0].edge).toBe('#ff5500');
    expect(exportPalette[4].edge).toBe('#3366ff');
    expect(exportPalette[5].edge).toBe('#00cc88');
    expect(exportPalette[1].edge).toBe(NODE_COLOR_PALETTE[1].edge);

    resetGraphLevelColors();
    expect(listener).toHaveBeenCalledTimes(4);
    expect(window.localStorage.getItem(GRAPH_LEVEL_COLORS_STORAGE_KEY)).toBeNull();
    expect(getGraphLevelColors()).toEqual({});

    unsub();
  });
});
