import type { Edge } from '@xyflow/react';
import type { KnowledgeGraph, KnowledgeNode } from '@knowledge-vault/shared';
import type { FlowTreeNode } from './TreeNode';

const PNG_LEVEL_COLORS = [
  { lightBg: '#ecfdf5', lightBorder: '#34d399', darkBg: '#0f2f26', darkBorder: '#34d399', accent: '#059669' }, // Emerald
  { lightBg: '#eff6ff', lightBorder: '#60a5fa', darkBg: '#172554', darkBorder: '#60a5fa', accent: '#2563eb' }, // Blue
  { lightBg: '#fffbeb', lightBorder: '#fbbf24', darkBg: '#3b2508', darkBorder: '#fbbf24', accent: '#d97706' }, // Amber
  { lightBg: '#fdf2f8', lightBorder: '#f472b6', darkBg: '#3f1228', darkBorder: '#f472b6', accent: '#db2777' }, // Pink
  { lightBg: '#f5f3ff', lightBorder: '#a78bfa', darkBg: '#251548', darkBorder: '#a78bfa', accent: '#7c3aed' }, // Violet
  { lightBg: '#ecfeff', lightBorder: '#22d3ee', darkBg: '#0c2e38', darkBorder: '#22d3ee', accent: '#0891b2' }, // Cyan
];

const PNG_ROOT_COLOR = {
  lightBg: '#26384d',
  lightBorder: '#4c6582',
  darkBg: '#26384d',
  darkBorder: '#4c6582',
  accent: '#4c6582',
};

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'knowledge-graph'
  );
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) lines.length = maxLines;

  // Truncate final line if it still overflows
  const lastIdx = lines.length - 1;
  if (lastIdx >= 0 && ctx.measureText(lines[lastIdx]).width > maxWidth) {
    let trimmed = lines[lastIdx];
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    lines[lastIdx] = `${trimmed}…`;
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function exportGraphAsPng(
  graph: KnowledgeGraph,
  flowNodes: FlowTreeNode[],
  flowEdges: Edge[],
): void {
  if (flowNodes.length === 0) return;

  const isDark = document.documentElement.classList.contains('dark');
  const bg = isDark ? '#1c2129' : '#f2f1ec';
  const dotColor = isDark ? '#363d46' : '#c7c3b7';

  // Estimate node boxes matching canvas layout
  const boxes = new Map<
    string,
    { x: number; y: number; w: number; h: number; node: FlowTreeNode }
  >();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const fn of flowNodes) {
    const isRoot = fn.data.depth === 0;
    const w = isRoot ? 190 : 210;
    const h = isRoot ? 62 : 66;
    const x = fn.position.x;
    const y = fn.position.y;
    boxes.set(fn.id, { x, y, w, h, node: fn });
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  }

  const padding = 64;
  const logicalW = Math.max(600, maxX - minX + padding * 2);
  const logicalH = Math.max(360, maxY - minY + padding * 2);
  const scale = Math.min(2, Math.max(1, 3200 / Math.max(logicalW, logicalH)));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(logicalW * scale);
  canvas.height = Math.round(logicalH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle dot grid
  ctx.fillStyle = dotColor;
  for (let gx = 22; gx < logicalW; gx += 22) {
    for (let gy = 22; gy < logicalH; gy += 22) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  const ox = padding - minX;
  const oy = padding - minY;

  // Draw curved bezier edges
  for (const edge of flowEdges) {
    const src = boxes.get(edge.source);
    const tgt = boxes.get(edge.target);
    if (!src || !tgt) continue;

    const x1 = src.x + src.w + ox;
    const y1 = src.y + src.h / 2 + oy;
    const x2 = tgt.x + ox;
    const y2 = tgt.y + tgt.h / 2 + oy;
    const cx = (x1 + x2) / 2;

    const stroke =
      (typeof edge.style?.stroke === 'string' && edge.style.stroke) ||
      (isDark ? '#7f93ad' : '#464e58');

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(cx, y1, cx, y2, x2, y2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Draw nodes
  for (const { x, y, w, h, node } of boxes.values()) {
    const nx = x + ox;
    const ny = y + oy;
    const isRoot = node.data.depth === 0;
    const palette = isRoot
      ? PNG_ROOT_COLOR
      : PNG_LEVEL_COLORS[(node.data.depth - 1) % PNG_LEVEL_COLORS.length];

    const fill = isRoot
      ? palette.darkBg
      : node.data.isCompleted
        ? isDark
          ? palette.accent
          : palette.accent
        : isDark
          ? palette.darkBg
          : palette.lightBg;
    const border = isRoot
      ? palette.accent
      : isDark
        ? palette.darkBorder
        : palette.lightBorder;
    const textColor = isRoot
      ? '#f0f6fc'
      : node.data.isCompleted
        ? '#ffffff'
        : isDark
          ? '#f0f6fc'
          : '#1c2129';

    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.35)' : 'rgba(28,33,41,0.10)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    drawRoundedRect(ctx, nx, ny, w, h, 12);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, nx, ny, w, h, 12);
    ctx.strokeStyle = border;
    ctx.lineWidth = isRoot ? 1.8 : 1.3;
    ctx.stroke();

    // Label text
    ctx.fillStyle = textColor;
    ctx.font = isRoot
      ? '600 14px Inter, Segoe UI, system-ui, sans-serif'
      : '500 12.5px Inter, Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = wrapText(ctx, node.data.label, w - 24, 3);
    const lineHeight = isRoot ? 18 : 16;
    const startY = ny + h / 2 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, nx + w / 2, startY + idx * lineHeight);
    });

    // Collapsed count badge (+N)
    if (node.data.isCollapsed && node.data.childCount > 0) {
      const bx = nx + w;
      const by = ny + h / 2;
      ctx.beginPath();
      ctx.arc(bx, by, 11, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#212730' : '#faf9f6';
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = isDark ? '#d1d7e0' : '#334155';
      ctx.font = '600 9.5px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillText(`+${node.data.childCount}`, bx, by + 0.5);
    }
  }

  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerDownload(blob, `${slugifyName(graph.folderName)}-graph.png`);
  }, 'image/png');
}

export function exportGraphAsHtml(graph: KnowledgeGraph): void {
  const isDark = document.documentElement.classList.contains('dark');
  const safeTitle = graph.folderName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const safePayload = JSON.stringify({
    folderName: graph.folderName,
    nodes: graph.nodes.map((n: KnowledgeNode) => ({
      id: n.id,
      parentNodeId: n.parentNodeId,
      label: n.label,
      level: n.level,
      summary: n.summary,
      keywords: n.keywords,
      pageRange: n.pageRange ?? null,
    })),
  }).replace(/<\/script>/gi, '<\\/script>');

  const html = `<!doctype html>
<html lang="en"${isDark ? ' class="dark"' : ''}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — Knowledge Graph</title>
  <style>
    :root {
      --bg: #f2f1ec;
      --dot: #c7c3b7;
      --panel: #faf9f6;
      --border: #dad7cd;
      --text: #1c2129;
      --muted: #5c6570;
      --accent: #212730;
      --shadow: 0 4px 12px rgba(28, 33, 41, 0.08);
    }
    .dark {
      --bg: #1c2129;
      --dot: #363d46;
      --panel: #212730;
      --border: #363d46;
      --text: #f0f6fc;
      --muted: #9198a1;
      --accent: #334358;
      --shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
      color-scheme: dark;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Inter, Segoe UI, system-ui, sans-serif;
      background: var(--bg);
      color: var(--text);
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    header {
      height: 48px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      padding: 0 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
      z-index: 10;
    }
    header h1 { font-size: 14px; font-weight: 600; }
    .controls { display: flex; gap: 6px; flex-wrap: wrap; }
    button.ctrl {
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    button.ctrl:hover { opacity: 0.85; }
    main { flex: 1; display: flex; min-height: 0; }
    #viewport {
      flex: 1;
      position: relative;
      overflow: hidden;
      cursor: grab;
      background-color: var(--bg);
      background-image: radial-gradient(var(--dot) 1.1px, transparent 1.1px);
      background-size: 22px 22px;
    }
    #viewport:active { cursor: grabbing; }
    #stage {
      position: absolute;
      top: 0;
      left: 0;
      transform-origin: 0 0;
    }
    #edges {
      position: absolute;
      top: 0;
      left: 0;
      overflow: visible;
      pointer-events: none;
    }
    .node {
      position: absolute;
      border-radius: 12px;
      border: 1.4px solid var(--border);
      box-shadow: var(--shadow);
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 10px 14px;
      font-size: 12.5px;
      font-weight: 500;
      line-height: 1.28;
      cursor: pointer;
      user-select: none;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .node:hover { transform: translateY(-1px); }
    .node.root {
      font-size: 14px;
      font-weight: 600;
      background: #26384d !important;
      border-color: #4c6582 !important;
      color: #f0f6fc !important;
    }
    .node.selected {
      box-shadow: 0 0 0 2.5px var(--accent), var(--shadow);
    }
    .badge {
      position: absolute;
      right: -11px;
      top: 50%;
      transform: translateY(-50%);
      width: 22px;
      height: 22px;
      border-radius: 999px;
      border: 1.3px solid var(--border);
      background: var(--panel);
      color: var(--text);
      font-size: 10px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 2;
    }
    .badge:hover { opacity: 0.9; transform: translateY(-50%) scale(1.08); }
    aside {
      width: 320px;
      flex-shrink: 0;
      border-left: 1px solid var(--border);
      background: var(--panel);
      padding: 20px;
      overflow-y: auto;
    }
    aside h2 { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
    .meta { font-size: 11px; color: var(--muted); margin-bottom: 14px; }
    .summary { font-size: 13px; line-height: 1.6; margin-bottom: 16px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
    }
    .zoom-hint {
      position: absolute;
      bottom: 12px;
      left: 14px;
      font-size: 11px;
      color: var(--muted);
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 4px 9px;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <header>
    <h1>${safeTitle} — Knowledge Graph</h1>
    <div class="controls">
      <button class="ctrl" onclick="expandAll()">Expand All</button>
      <button class="ctrl" onclick="collapseAll()">Collapse</button>
      <button class="ctrl" onclick="fitView()">Fit View</button>
      <button class="ctrl" onclick="toggleTheme()">Theme</button>
    </div>
  </header>
  <main>
    <div id="viewport">
      <div id="stage">
        <svg id="edges"></svg>
        <div id="nodes"></div>
      </div>
      <div class="zoom-hint">Drag to pan • Scroll to zoom • Click +/− to expand</div>
    </div>
    <aside>
      <h2 id="d-title">Select a node</h2>
      <div id="d-meta" class="meta"></div>
      <p id="d-summary" class="summary"></p>
      <div id="d-keywords" class="chips"></div>
    </aside>
  </main>
  <script>
    const DATA = ${safePayload};
    const PALETTE = [
      { lBg: '#ecfdf5', lBd: '#34d399', lTx: '#064e3b', dBg: '#0f2f26', dBd: '#34d399', dTx: '#d1fae5', edge: '#10b981' },
      { lBg: '#eff6ff', lBd: '#60a5fa', lTx: '#1e3a8a', dBg: '#172554', dBd: '#60a5fa', dTx: '#dbeafe', edge: '#3b82f6' },
      { lBg: '#fffbeb', lBd: '#fbbf24', lTx: '#78350f', dBg: '#3b2508', dBd: '#fbbf24', dTx: '#fef3c7', edge: '#f59e0b' },
      { lBg: '#fdf2f8', lBd: '#f472b6', lTx: '#831843', dBg: '#3f1228', dBd: '#f472b6', dTx: '#fce7f3', edge: '#ec4899' },
      { lBg: '#f5f3ff', lBd: '#a78bfa', lTx: '#4c1d95', dBg: '#251548', dBd: '#a78bfa', dTx: '#ede9fe', edge: '#8b5cf6' },
      { lBg: '#ecfeff', lBd: '#22d3ee', lTx: '#164e63', dBg: '#0c2e38', dBd: '#22d3ee', dTx: '#cffafe', edge: '#06b6d4' },
    ];

    const byId = new Map(DATA.nodes.map(n => [n.id, n]));
    const childrenMap = new Map();
    for (const n of DATA.nodes) {
      const p = n.parentNodeId || '__root__';
      if (!childrenMap.has(p)) childrenMap.set(p, []);
      childrenMap.get(p).push(n);
    }

    const collapsed = new Set();
    if (DATA.nodes.length > 20) {
      for (const n of DATA.nodes) {
        if (n.level >= 1 && (childrenMap.get(n.id) || []).length > 0) collapsed.add(n.id);
      }
    }

    let selectedId = DATA.nodes[0] ? DATA.nodes[0].id : null;
    let panX = 40, panY = 40, zoom = 1;
    let bounds = { minX: 0, minY: 0, maxX: 600, maxY: 400 };

    const viewport = document.getElementById('viewport');
    const stage = document.getElementById('stage');
    const edgesEl = document.getElementById('edges');
    const nodesEl = document.getElementById('nodes');

    function applyTransform() {
      stage.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')';
    }

    function selectNode(id) {
      selectedId = id;
      const n = byId.get(id);
      if (!n) return;
      document.getElementById('d-title').textContent = n.label;
      document.getElementById('d-meta').textContent = n.pageRange
        ? 'Pages ' + n.pageRange.start + '–' + n.pageRange.end
        : 'Level ' + n.level;
      document.getElementById('d-summary').textContent = n.summary || '';
      const kw = document.getElementById('d-keywords');
      kw.innerHTML = '';
      (n.keywords || []).forEach(k => {
        const s = document.createElement('span');
        s.className = 'chip';
        s.textContent = k;
        kw.appendChild(s);
      });
      render();
    }

    function computeLayout() {
      const H_GAP = 275;
      const V_GAP = 24;
      const NODE_H_ROOT = 58;
      const NODE_H = 62;
      const NODE_W_ROOT = 185;
      const NODE_W = 205;

      const subtreeH = new Map();
      function measure(id, depth) {
        const kids = collapsed.has(id) ? [] : (childrenMap.get(id) || []);
        const selfH = depth === 0 ? NODE_H_ROOT : NODE_H;
        if (kids.length === 0) {
          subtreeH.set(id, selfH);
          return selfH;
        }
        let sum = 0;
        kids.forEach((k, i) => {
          sum += measure(k.id, depth + 1);
          if (i < kids.length - 1) sum += V_GAP;
        });
        const total = Math.max(selfH, sum);
        subtreeH.set(id, total);
        return total;
      }

      const roots = childrenMap.get('__root__') || [];
      let totalRootH = 0;
      roots.forEach((r, i) => {
        totalRootH += measure(r.id, 0);
        if (i < roots.length - 1) totalRootH += V_GAP * 2;
      });

      const placed = [];
      const edgeList = [];

      function place(node, depth, x, topY) {
        const w = depth === 0 ? NODE_W_ROOT : NODE_W;
        const h = depth === 0 ? NODE_H_ROOT : NODE_H;
        const branchH = subtreeH.get(node.id) || h;
        const y = topY + (branchH - h) / 2;
        placed.push({ node, depth, x, y, w, h });

        const kids = collapsed.has(node.id) ? [] : (childrenMap.get(node.id) || []);
        let cursor = topY;
        kids.forEach((k) => {
          const kh = subtreeH.get(k.id) || NODE_H;
          const childPos = place(k, depth + 1, x + H_GAP, cursor);
          edgeList.push({
            x1: x + w,
            y1: y + h / 2,
            x2: childPos.x,
            y2: childPos.y + childPos.h / 2,
            color: PALETTE[depth % PALETTE.length].edge,
          });
          cursor += kh + V_GAP;
        });
        return { x, y, w, h };
      }

      let curY = 0;
      roots.forEach((r) => {
        place(r, 0, 0, curY);
        curY += (subtreeH.get(r.id) || NODE_H_ROOT) + V_GAP * 2;
      });

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of placed) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x + p.w);
        maxY = Math.max(maxY, p.y + p.h);
      }
      if (!isFinite(minX)) bounds = { minX: 0, minY: 0, maxX: 400, maxY: 200 };
      else bounds = { minX, minY, maxX, maxY };

      return { placed, edgeList };
    }

    function render() {
      const isDark = document.documentElement.classList.contains('dark');
      const { placed, edgeList } = computeLayout();

      edgesEl.innerHTML = '';
      for (const e of edgeList) {
        const cx = (e.x1 + e.x2) / 2;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M ' + e.x1 + ' ' + e.y1 + ' C ' + cx + ' ' + e.y1 + ', ' + cx + ' ' + e.y2 + ', ' + e.x2 + ' ' + e.y2);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', e.color);
        path.setAttribute('stroke-width', '2');
        edgesEl.appendChild(path);
      }

      nodesEl.innerHTML = '';
      for (const p of placed) {
        const el = document.createElement('div');
        el.className = 'node' + (p.depth === 0 ? ' root' : '') + (p.node.id === selectedId ? ' selected' : '');
        el.style.left = p.x + 'px';
        el.style.top = p.y + 'px';
        el.style.width = p.w + 'px';
        el.style.height = p.h + 'px';

        if (p.depth > 0) {
          const pal = PALETTE[(p.depth - 1) % PALETTE.length];
          el.style.background = isDark ? pal.dBg : pal.lBg;
          el.style.borderColor = isDark ? pal.dBd : pal.lBd;
          el.style.color = isDark ? pal.dTx : pal.lTx;
        }

        const span = document.createElement('span');
        span.textContent = p.node.label;
        el.appendChild(span);

        el.onclick = () => selectNode(p.node.id);

        const kids = childrenMap.get(p.node.id) || [];
        if (kids.length > 0) {
          const badge = document.createElement('div');
          badge.className = 'badge';
          const isCol = collapsed.has(p.node.id);
          badge.textContent = isCol ? '+' + kids.length : '−';
          if (p.depth > 0) {
            const pal = PALETTE[(p.depth - 1) % PALETTE.length];
            badge.style.borderColor = isDark ? pal.dBd : pal.lBd;
          }
          badge.onclick = (ev) => {
            ev.stopPropagation();
            if (collapsed.has(p.node.id)) collapsed.delete(p.node.id);
            else collapsed.add(p.node.id);
            render();
          };
          el.appendChild(badge);
        }
        nodesEl.appendChild(el);
      }
      applyTransform();
    }

    function fitView() {
      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight;
      const gw = bounds.maxX - bounds.minX + 120;
      const gh = bounds.maxY - bounds.minY + 120;
      zoom = Math.min(1.1, Math.max(0.18, Math.min(vw / gw, vh / gh)));
      panX = (vw - (bounds.maxX - bounds.minX) * zoom) / 2 - bounds.minX * zoom;
      panY = (vh - (bounds.maxY - bounds.minY) * zoom) / 2 - bounds.minY * zoom;
      applyTransform();
    }

    function expandAll() { collapsed.clear(); render(); fitView(); }
    function collapseAll() {
      collapsed.clear();
      for (const n of DATA.nodes) {
        if (n.level >= 1 && (childrenMap.get(n.id) || []).length > 0) collapsed.add(n.id);
      }
      render();
      fitView();
    }
    function toggleTheme() { document.documentElement.classList.toggle('dark'); render(); }

    let dragging = false, sx = 0, sy = 0;
    viewport.addEventListener('mousedown', (e) => {
      if (e.target.closest('.node')) return;
      dragging = true;
      sx = e.clientX - panX;
      sy = e.clientY - panY;
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      panX = e.clientX - sx;
      panY = e.clientY - sy;
      applyTransform();
    });
    window.addEventListener('mouseup', () => { dragging = false; });
    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      const next = Math.min(2.2, Math.max(0.15, zoom * factor));
      panX = mx - (mx - panX) * (next / zoom);
      panY = my - (my - panY) * (next / zoom);
      zoom = next;
      applyTransform();
    }, { passive: false });

    if (selectedId) selectNode(selectedId);
    else render();
    setTimeout(fitView, 20);
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${slugifyName(graph.folderName)}-graph.html`);
}
