import type {
  KnowledgeEdge,
  KnowledgeNode,
  KnowledgeNodeType,
  PageRange,
} from '@knowledge-vault/shared';

export function nodeTypeForLevel(level: number): KnowledgeNodeType {
  if (level === 0) return 'subject';
  if (level === 1) return 'unit';
  if (level === 2) return 'topic';
  if (level === 3) return 'subtopic';
  return 'concept';
}

export function sanitizeId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

/**
 * Recomputes level, type, bottom-up pageRange, and sorts siblings in natural
 * document reading order (pageRange.start ascending).
 */
export function finalizeTree(
  rawNodes: KnowledgeNode[],
  rawEdges: KnowledgeEdge[],
  options: { maxChildrenFallback?: number } = {},
): { nodes: KnowledgeNode[]; edges: KnowledgeEdge[]; maxDepth: number } {
  // Deduplicate node IDs
  const nodeMap = new Map<string, KnowledgeNode>();
  for (const node of rawNodes) {
    if (!nodeMap.has(node.id)) {
      nodeMap.set(node.id, { ...node, references: [...node.references], keywords: [...node.keywords] });
    }
  }

  // Normalize parent links & prevent cycles
  const childrenMap = new Map<string | null, KnowledgeNode[]>();
  for (const node of nodeMap.values()) {
    const parentId =
      node.parentNodeId && nodeMap.has(node.parentNodeId) && node.parentNodeId !== node.id
        ? node.parentNodeId
        : null;
    node.parentNodeId = parentId;
    const list = childrenMap.get(parentId) ?? [];
    list.push(node);
    childrenMap.set(parentId, list);
  }

  // Pass 1: assign level & type top-down and compute bottom-up pageRange
  const visited = new Set<string>();
  const assignMeta = (node: KnowledgeNode, level: number): PageRange | null => {
    if (visited.has(node.id)) return node.pageRange ?? null;
    visited.add(node.id);

    node.level = level;
    node.type = nodeTypeForLevel(level);

    let minPage = Infinity;
    let maxPage = -Infinity;

    for (const ref of node.references) {
      if (ref.pageNumber > 0) {
        if (ref.pageNumber < minPage) minPage = ref.pageNumber;
        if (ref.pageNumber > maxPage) maxPage = ref.pageNumber;
      }
    }
    if (node.pageRange) {
      if (node.pageRange.start > 0 && node.pageRange.start < minPage) minPage = node.pageRange.start;
      if (node.pageRange.end > maxPage) maxPage = node.pageRange.end;
    }

    const kids = childrenMap.get(node.id) ?? [];
    for (const child of kids) {
      const childRange = assignMeta(child, level + 1);
      if (childRange) {
        if (childRange.start < minPage) minPage = childRange.start;
        if (childRange.end > maxPage) maxPage = childRange.end;
      }
    }

    if (Number.isFinite(minPage) && maxPage > 0) {
      node.pageRange = { start: minPage, end: maxPage };
    }
    return node.pageRange ?? null;
  };

  const roots = childrenMap.get(null) ?? [];
  for (const root of roots) {
    assignMeta(root, 0);
  }

  // Sort siblings in reading order by start page
  for (const list of childrenMap.values()) {
    list.sort((a, b) => {
      const aStart = a.pageRange?.start ?? Number.MAX_SAFE_INTEGER;
      const bStart = b.pageRange?.start ?? Number.MAX_SAFE_INTEGER;
      return aStart - bStart;
    });
  }

  // Optional safety fallback: if any node STILL has > maxChildrenFallback direct children
  // (e.g. when Gemini Pass 2 is unavailable), group contiguous siblings cleanly into sub-groups.
  const maxChildren = options.maxChildrenFallback;
  if (maxChildren && maxChildren >= 4) {
    let groupCounter = 0;
    const queue = [...roots];
    while (queue.length > 0) {
      const parent = queue.shift()!;
      const kids = childrenMap.get(parent.id) ?? [];

      if (kids.length > maxChildren) {
        const groupSize = Math.min(8, Math.max(5, Math.ceil(kids.length / 6)));
        const newGroups: KnowledgeNode[] = [];

        for (let i = 0; i < kids.length; i += groupSize) {
          const slice = kids.slice(i, i + groupSize);
          if (slice.length === 1 && newGroups.length > 0) {
            // Merge single trailing item into previous group
            const prevGroup = newGroups[newGroups.length - 1];
            const prevKids = childrenMap.get(prevGroup.id) ?? [];
            slice[0].parentNodeId = prevGroup.id;
            prevKids.push(slice[0]);
            childrenMap.set(prevGroup.id, prevKids);
            continue;
          }

          groupCounter += 1;
          const startPage = Math.min(
            ...slice.map((s) => s.pageRange?.start ?? Infinity).filter(Number.isFinite),
          );
          const endPage = Math.max(
            ...slice.map((s) => s.pageRange?.end ?? -Infinity).filter(Number.isFinite),
          );
          const hasPages = Number.isFinite(startPage) && Number.isFinite(endPage);
          const groupId = `${parent.id}_grp_${groupCounter}`;
          const firstShort = slice[0].label.split(/\s+/).slice(0, 3).join(' ');
          const lastShort = slice[slice.length - 1].label.split(/\s+/).slice(0, 3).join(' ');

          const groupNode: KnowledgeNode = {
            id: groupId,
            parentNodeId: parent.id,
            documentId: slice[0].documentId,
            documentName: slice[0].documentName,
            label:
              firstShort === lastShort
                ? firstShort
                : `${firstShort} — ${lastShort}`,
            type: nodeTypeForLevel(parent.level + 1),
            level: parent.level + 1,
            summary: `Groups ${slice.length} related subtopics: ${slice.map((s) => s.label).join(', ')}.`,
            keywords: Array.from(new Set(slice.flatMap((s) => s.keywords))).slice(0, 6),
            references: hasPages
              ? [{ pageNumber: startPage, snippet: `Covers pages ${startPage}–${endPage}` }]
              : [],
            pageRange: hasPages ? { start: startPage, end: endPage } : undefined,
          };

          for (const child of slice) {
            child.parentNodeId = groupId;
          }
          nodeMap.set(groupId, groupNode);
          childrenMap.set(groupId, slice);
          newGroups.push(groupNode);
        }

        childrenMap.set(parent.id, newGroups);
        queue.push(...newGroups);
      } else {
        queue.push(...kids);
      }
    }

    // Re-run level/type/pageRange pass after grouping
    visited.clear();
    for (const root of roots) {
      assignMeta(root, 0);
    }
  }

  // Emit ordered nodes and clean edges strictly matching parentNodeId links
  const orderedNodes: KnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  let maxDepth = 0;

  const emit = (node: KnowledgeNode): void => {
    orderedNodes.push(node);
    if (node.level > maxDepth) maxDepth = node.level;

    const kids = childrenMap.get(node.id) ?? [];
    for (const child of kids) {
      edges.push({
        id: `edge_${node.id}__${child.id}`,
        source: node.id,
        target: child.id,
        relation: 'contains',
      });
      emit(child);
    }
  };

  for (const root of roots) {
    emit(root);
  }

  // Ignore unused rawEdges param warning by keeping backward-compat signature
  void rawEdges;

  return { nodes: orderedNodes, edges, maxDepth };
}
