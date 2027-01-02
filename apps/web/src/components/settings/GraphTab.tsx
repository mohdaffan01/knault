import { useState } from 'react';
import {
  GRAPH_LEVEL_OPTIONS,
  getDefaultLevelColor,
  normalizeHexColor,
  resetGraphLevelColors,
  setGraphLevelColor,
  useGraphLevelColors,
} from '../../features/graph/graphColorSettings';
import {
  DEFAULT_GRAPH_EDGE_STYLE,
  GRAPH_EDGE_STYLE_OPTIONS,
  resetGraphEdgeStyle,
  setGraphEdgeStyle,
  useGraphEdgeStyle,
} from '../../features/graph/graphEdgeSettings';

export function GraphTab() {
  const overrides = useGraphLevelColors();
  const edgeStyle = useGraphEdgeStyle();
  const [draftHex, setDraftHex] = useState<Partial<Record<number, string>>>({});
  const [isNodeColorOpen, setIsNodeColorOpen] = useState(false);
  const [isEdgeStyleOpen, setIsEdgeStyleOpen] = useState(false);
  const customCount = Object.keys(overrides).length;
  const hasCustomColors = customCount > 0;
  const hasCustomEdgeStyle = edgeStyle !== DEFAULT_GRAPH_EDGE_STYLE;
  const hasCustomSettings = hasCustomColors || hasCustomEdgeStyle;
  const activeEdgeStyleLabel =
    GRAPH_EDGE_STYLE_OPTIONS.find((opt) => opt.value === edgeStyle)?.label ?? 'Curved';

  function handleColorPickerChange(level: number, value: string) {
    setDraftHex((prev) => ({ ...prev, [level]: value }));
    setGraphLevelColor(level, value);
  }

  function handleHexInputChange(level: number, value: string) {
    setDraftHex((prev) => ({ ...prev, [level]: value }));
    const normalized = normalizeHexColor(value);
    if (normalized) {
      setGraphLevelColor(level, normalized);
    }
  }

  function handleHexInputBlur(level: number) {
    setDraftHex((prev) => {
      const next = { ...prev };
      delete next[level];
      return next;
    });
  }

  function handleReset() {
    setDraftHex({});
    resetGraphLevelColors();
    resetGraphEdgeStyle();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Graph
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Configure node, edge, minimap, and export appearance. Changes save automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasCustomSettings}
          className="shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Reset
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/60">
        <button
          type="button"
          aria-expanded={isNodeColorOpen}
          aria-controls="graph-node-color-panel"
          onClick={() => setIsNodeColorOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Node Color
              </span>
              {hasCustomColors && (
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                  {customCount} custom
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Levels 0–6+ custom palette overrides
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
              {GRAPH_LEVEL_OPTIONS.map(({ level }) => (
                <span
                  key={level}
                  className="inline-block h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: overrides[level] ?? getDefaultLevelColor(level) }}
                />
              ))}
            </div>
            <svg
              className={`h-4 w-4 text-slate-400 transition-transform ${
                isNodeColorOpen ? 'rotate-180' : ''
              }`}
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </button>

        {isNodeColorOpen && (
          <div
            id="graph-node-color-panel"
            className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800"
          >
            {GRAPH_LEVEL_OPTIONS.map(({ level, label, description }) => {
              const activeColor = overrides[level] ?? getDefaultLevelColor(level);
              const inputValue = draftHex[level] ?? activeColor;
              const isCustom = Boolean(overrides[level]);

              return (
                <div
                  key={level}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: activeColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {label}
                        </span>
                        {isCustom && (
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-1 py-0.5 text-[9px] font-medium text-slate-600 dark:text-slate-300">
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                        {description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label={`${label} color picker`}
                      value={activeColor}
                      onChange={(e) => handleColorPickerChange(level, e.target.value)}
                      className="h-7 w-8 cursor-pointer rounded border border-slate-200 dark:border-slate-700 bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      aria-label={`${label} hex color`}
                      value={inputValue}
                      onChange={(e) => handleHexInputChange(level, e.target.value)}
                      onBlur={() => handleHexInputBlur(level)}
                      placeholder={getDefaultLevelColor(level)}
                      spellCheck={false}
                      className="w-20 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1 font-mono text-[11px] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/60">
        <button
          type="button"
          aria-expanded={isEdgeStyleOpen}
          aria-controls="graph-edge-style-panel"
          onClick={() => setIsEdgeStyleOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Edge Style
              </span>
              {hasCustomEdgeStyle && (
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                  {activeEdgeStyleLabel}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Choose curved, smooth step, or straight connectors
            </p>
          </div>

          <svg
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              isEdgeStyleOpen ? 'rotate-180' : ''
            }`}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {isEdgeStyleOpen && (
          <div
            id="graph-edge-style-panel"
            role="radiogroup"
            aria-label="Edge style"
            className="grid grid-cols-3 gap-2 border-t border-slate-200 dark:border-slate-800 p-3"
          >
            {GRAPH_EDGE_STYLE_OPTIONS.map(({ value, label, description }) => {
              const isSelected = edgeStyle === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setGraphEdgeStyle(value)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="text-xs font-medium">{label}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                    {description}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
