// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GRAPH_EDGE_STYLE,
  GRAPH_EDGE_STYLE_STORAGE_KEY,
  getGraphEdgeStyle,
  normalizeGraphEdgeStyle,
  resetGraphEdgeStyle,
  setGraphEdgeStyle,
  subscribeGraphEdgeStyle,
  type GraphEdgeStyle,
} from './graphEdgeSettings';

describe('graphEdgeSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetGraphEdgeStyle();
  });

  it('normalizes valid styles and rejects unknown values', () => {
    expect(normalizeGraphEdgeStyle('default')).toBe('default');
    expect(normalizeGraphEdgeStyle('smoothstep')).toBe('smoothstep');
    expect(normalizeGraphEdgeStyle('straight')).toBe('straight');
    expect(normalizeGraphEdgeStyle('bezier')).toBeNull();
    expect(normalizeGraphEdgeStyle('')).toBeNull();
    expect(normalizeGraphEdgeStyle(null)).toBeNull();
  });

  it('defaults to curved and falls back when storage contains an invalid value', () => {
    expect(getGraphEdgeStyle()).toBe(DEFAULT_GRAPH_EDGE_STYLE);
    window.localStorage.setItem(GRAPH_EDGE_STYLE_STORAGE_KEY, 'unknown');
    expect(getGraphEdgeStyle()).toBe('default');
  });

  it('persists updates, notifies subscribers, and resets cleanly', () => {
    const listener = vi.fn();
    const unsub = subscribeGraphEdgeStyle(listener);

    expect(setGraphEdgeStyle('smoothstep')).toBe(true);
    expect(getGraphEdgeStyle()).toBe('smoothstep');
    expect(window.localStorage.getItem(GRAPH_EDGE_STYLE_STORAGE_KEY)).toBe('smoothstep');
    expect(listener).toHaveBeenCalledTimes(1);

    expect(setGraphEdgeStyle('straight')).toBe(true);
    expect(getGraphEdgeStyle()).toBe('straight');
    expect(listener).toHaveBeenCalledTimes(2);

    expect(setGraphEdgeStyle('invalid' as GraphEdgeStyle)).toBe(false);
    expect(getGraphEdgeStyle()).toBe('straight');
    expect(listener).toHaveBeenCalledTimes(2);

    resetGraphEdgeStyle();
    expect(getGraphEdgeStyle()).toBe('default');
    expect(window.localStorage.getItem(GRAPH_EDGE_STYLE_STORAGE_KEY)).toBeNull();
    expect(listener).toHaveBeenCalledTimes(3);

    unsub();
  });
});
