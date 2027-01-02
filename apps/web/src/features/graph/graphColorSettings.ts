import { useSyncExternalStore } from 'react';
import {
  EXPORT_PALETTE,
  NODE_COLOR_PALETTE,
  ROOT_NODE_COLOR,
  type ExportPaletteEntry,
  type NodeColorShades,
} from './treeNodeTheme';

export const GRAPH_LEVEL_COLORS_STORAGE_KEY = 'knault:graph-level-colors';
export const MAX_CUSTOM_GRAPH_LEVEL = 6;

export interface GraphLevelOption {
  level: number;
  label: string;
  description: string;
}

export const GRAPH_LEVEL_OPTIONS: GraphLevelOption[] = [
  { level: 0, label: 'Level 0 (Root)', description: 'Central topic node' },
  { level: 1, label: 'Level 1', description: 'Top-level sections' },
  { level: 2, label: 'Level 2', description: 'Sub-sections' },
  { level: 3, label: 'Level 3', description: 'Nested topics' },
  { level: 4, label: 'Level 4', description: 'Sub-topics' },
  { level: 5, label: 'Level 5', description: 'Detailed items' },
  { level: 6, label: 'Level 6+', description: 'Deeply nested nodes' },
];

export type GraphLevelColorOverrides = Partial<Record<number, string>>;

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedOverrides: GraphLevelColorOverrides = {};
const EMPTY_OVERRIDES: GraphLevelColorOverrides = {};

export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  const shortMatch = /^#?([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const fullMatch = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHexColor(hex) ?? '#3b82f6';
  const value = normalized.slice(1);
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a: string, b: string, weightA: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const wb = 1 - weightA;
  return rgbToHex(ar * weightA + br * wb, ag * weightA + bg * wb, ab * weightA + bb * wb);
}

function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function getContrastingTextColor(bgHex: string): string {
  return relativeLuminance(bgHex) > 0.45 ? '#0f172a' : '#f8fafc';
}

export function getDefaultLevelColor(level: number): string {
  if (level <= 0) return ROOT_NODE_COLOR.edge;
  const idx = (level - 1) % NODE_COLOR_PALETTE.length;
  return NODE_COLOR_PALETTE[idx].edge;
}

export function buildCustomNodeShades(hex: string): NodeColorShades {
  const accent = normalizeHexColor(hex) ?? '#3b82f6';
  return {
    lightBg: mixHex(accent, '#ffffff', 0.14),
    lightBorder: mixHex(accent, '#ffffff', 0.7),
    lightText: mixHex(accent, '#0f172a', 0.22),
    darkBg: mixHex(accent, '#0f172a', 0.26),
    darkBorder: mixHex(accent, '#ffffff', 0.72),
    darkText: mixHex(accent, '#ffffff', 0.18),
    accent,
  };
}

function levelKey(depth: number): number {
  if (depth <= 0) return 0;
  return depth >= MAX_CUSTOM_GRAPH_LEVEL ? MAX_CUSTOM_GRAPH_LEVEL : depth;
}

export function resolveCustomNodeHex(
  depth: number,
  overrides: GraphLevelColorOverrides,
): string | null {
  const raw = overrides[levelKey(depth)];
  return raw ? normalizeHexColor(raw) : null;
}

function parseOverrides(raw: string | null): GraphLevelColorOverrides {
  if (!raw) return EMPTY_OVERRIDES;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return EMPTY_OVERRIDES;
    }
    const next: GraphLevelColorOverrides = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const lvl = Number(k);
      if (!Number.isInteger(lvl) || lvl < 0 || lvl > MAX_CUSTOM_GRAPH_LEVEL || typeof v !== 'string') continue;
      const norm = normalizeHexColor(v);
      if (norm) next[lvl] = norm;
    }
    return Object.keys(next).length > 0 ? next : EMPTY_OVERRIDES;
  } catch {
    return EMPTY_OVERRIDES;
  }
}

export function getGraphLevelColors(): GraphLevelColorOverrides {
  if (typeof window === 'undefined' || !window.localStorage) {
    return EMPTY_OVERRIDES;
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GRAPH_LEVEL_COLORS_STORAGE_KEY);
  } catch {
    return EMPTY_OVERRIDES;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedOverrides = parseOverrides(raw);
  }
  return cachedOverrides;
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function setGraphLevelColor(level: number, hex: string): boolean {
  const normalized = normalizeHexColor(hex);
  if (!normalized || !Number.isInteger(level) || level < 0 || level > MAX_CUSTOM_GRAPH_LEVEL) {
    return false;
  }
  const current = getGraphLevelColors();
  const next: GraphLevelColorOverrides = { ...current, [level]: normalized };
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedOverrides = next;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(GRAPH_LEVEL_COLORS_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota / privacy mode errors; keep in-memory state updated.
    }
  }
  notifyListeners();
  return true;
}

export function resetGraphLevelColors(): void {
  cachedRaw = null;
  cachedOverrides = EMPTY_OVERRIDES;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(GRAPH_LEVEL_COLORS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
  }
  notifyListeners();
}

export function subscribeGraphLevelColors(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === GRAPH_LEVEL_COLORS_STORAGE_KEY || e.key === null) {
      cachedRaw = undefined;
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

export function useGraphLevelColors(): GraphLevelColorOverrides {
  return useSyncExternalStore(
    subscribeGraphLevelColors,
    getGraphLevelColors,
    () => EMPTY_OVERRIDES,
  );
}

export function getEffectiveNodeShades(
  depth: number,
  colorIndex: number,
  overrides: GraphLevelColorOverrides = getGraphLevelColors(),
): NodeColorShades {
  const customHex = resolveCustomNodeHex(depth, overrides);
  if (customHex) return buildCustomNodeShades(customHex);
  if (depth === 0) return ROOT_NODE_COLOR.shades;
  return NODE_COLOR_PALETTE[Math.abs(colorIndex) % NODE_COLOR_PALETTE.length].shades;
}

export function getEffectiveExportPalette(
  overrides: GraphLevelColorOverrides = getGraphLevelColors(),
): ExportPaletteEntry[] {
  return EXPORT_PALETTE.map((entry, idx) => {
    const level = idx + 1;
    const customHex = resolveCustomNodeHex(level, overrides);
    if (!customHex) return entry;
    const shades = buildCustomNodeShades(customHex);
    return {
      lBg: shades.lightBg,
      lBd: shades.lightBorder,
      lTx: shades.lightText,
      dBg: shades.darkBg,
      dBd: shades.darkBorder,
      dTx: shades.darkText,
      edge: shades.accent,
    };
  });
}
