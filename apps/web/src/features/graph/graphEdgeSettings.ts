import { useSyncExternalStore } from 'react';

export type GraphEdgeStyle = 'default' | 'smoothstep' | 'straight';

export const GRAPH_EDGE_STYLE_STORAGE_KEY = 'knault:graph-edge-style';
export const DEFAULT_GRAPH_EDGE_STYLE: GraphEdgeStyle = 'default';

export interface GraphEdgeStyleOption {
  value: GraphEdgeStyle;
  label: string;
  description: string;
}

export const GRAPH_EDGE_STYLE_OPTIONS: GraphEdgeStyleOption[] = [
  { value: 'default', label: 'Curved', description: 'Smooth bezier curves' },
  { value: 'smoothstep', label: 'Smooth Step', description: 'Rounded right-angle connectors' },
  { value: 'straight', label: 'Straight', description: 'Direct straight lines' },
];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedStyle: GraphEdgeStyle = DEFAULT_GRAPH_EDGE_STYLE;

/** Normalizes an unknown stored value into a supported `GraphEdgeStyle`. */
export function normalizeGraphEdgeStyle(input: unknown): GraphEdgeStyle | null {
  if (input === 'default' || input === 'smoothstep' || input === 'straight') {
    return input;
  }
  return null;
}

function parseStyle(raw: string | null): GraphEdgeStyle {
  return normalizeGraphEdgeStyle(raw) ?? DEFAULT_GRAPH_EDGE_STYLE;
}

/** Reads the persisted graph edge style from `localStorage`, defaulting to `'default'`. */
export function getGraphEdgeStyle(): GraphEdgeStyle {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_GRAPH_EDGE_STYLE;
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GRAPH_EDGE_STYLE_STORAGE_KEY);
  } catch {
    return DEFAULT_GRAPH_EDGE_STYLE;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedStyle = parseStyle(raw);
  }
  return cachedStyle;
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

/** Persists a valid edge style and notifies subscribers; returns `false` if invalid. */
export function setGraphEdgeStyle(style: GraphEdgeStyle): boolean {
  const normalized = normalizeGraphEdgeStyle(style);
  if (!normalized) return false;
  cachedRaw = normalized;
  cachedStyle = normalized;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(GRAPH_EDGE_STYLE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota / privacy mode errors; keep in-memory state updated.
    }
  }
  notifyListeners();
  return true;
}

/** Clears the saved edge style override and restores the default `'default'` bezier style. */
export function resetGraphEdgeStyle(): void {
  cachedRaw = null;
  cachedStyle = DEFAULT_GRAPH_EDGE_STYLE;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(GRAPH_EDGE_STYLE_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
  }
  notifyListeners();
}

/** Subscribes to in-tab and cross-tab `localStorage` changes for the graph edge style. */
export function subscribeGraphEdgeStyle(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === GRAPH_EDGE_STYLE_STORAGE_KEY || e.key === null) {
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

/** React hook returning the active graph edge style, updated reactively on changes. */
export function useGraphEdgeStyle(): GraphEdgeStyle {
  return useSyncExternalStore(
    subscribeGraphEdgeStyle,
    getGraphEdgeStyle,
    () => DEFAULT_GRAPH_EDGE_STYLE,
  );
}
