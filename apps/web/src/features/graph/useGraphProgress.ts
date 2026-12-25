import { useCallback, useEffect, useState } from 'react';
import type { KnowledgeNode } from '@knowledge-vault/shared';

function loadCompletedIds(storageKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

export function useGraphProgress(
  folderId: string,
  nodeById: Map<string, KnowledgeNode>,
  childrenByParent: Map<string, KnowledgeNode[]>,
) {
  const storageKey = `knowledge-vault-read-nodes-v1:${folderId}`;
  const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
    loadCompletedIds(storageKey),
  );

  useEffect(() => {
    setCompletedIds(loadCompletedIds(storageKey));
  }, [storageKey]);

  const toggleCompleted = useCallback(
    (nodeId: string) => {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        const shouldMark = !prev.has(nodeId);

        // Propagate DOWN: mark/unmark this node + all descendants recursively
        const stack = [nodeId];
        while (stack.length > 0) {
          const current = stack.pop()!;
          if (shouldMark) {
            next.add(current);
          } else {
            next.delete(current);
          }
          const kids = childrenByParent.get(current) ?? [];
          for (const kid of kids) {
            stack.push(kid.id);
          }
        }

        // Propagate UP: auto-mark/unmark ancestors based on sibling completion
        let parentId = nodeById.get(nodeId)?.parentNodeId ?? null;
        while (parentId) {
          const siblings = childrenByParent.get(parentId) ?? [];
          if (siblings.length > 0) {
            if (siblings.every((s) => next.has(s.id))) {
              next.add(parentId);
            } else {
              next.delete(parentId);
            }
          }
          parentId = nodeById.get(parentId)?.parentNodeId ?? null;
        }

        try {
          localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    },
    [storageKey, childrenByParent, nodeById],
  );

  return { completedIds, toggleCompleted };
}
