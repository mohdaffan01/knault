import { describe, expect, it, vi } from 'vitest';
import type { KnowledgeNode, StickyNote } from '@knowledge-vault/shared';
import { computeMindMapLayout, getInitialCollapsedIds } from './graphLayout';

function makeNode(
  id: string,
  parentNodeId: string | null,
  level: number,
  label = id,
): KnowledgeNode {
  return {
    id,
    parentNodeId,
    label,
    type: level === 0 ? 'subject' : level === 1 ? 'unit' : 'topic',
    level,
    summary: '',
    keywords: [],
    references: [],
  };
}

describe('getInitialCollapsedIds', () => {
  it('keeps all nodes expanded when total count is 20 or fewer', () => {
    const nodes = [
      makeNode('root', null, 0),
      ...Array.from({ length: 19 }, (_, idx) =>
        makeNode(`n-${idx}`, idx === 0 ? 'root' : 'n-0', idx === 0 ? 1 : 2),
      ),
    ];

    expect(nodes.length).toBe(20);
    expect(getInitialCollapsedIds(nodes).size).toBe(0);
  });

  it('collapses only level >= 1 nodes that have children when total count exceeds 20', () => {
    const nodes: KnowledgeNode[] = [
      makeNode('root', null, 0),
      makeNode('unit-1', 'root', 1),
      makeNode('unit-leaf', 'root', 1),
      makeNode('topic-1', 'unit-1', 2),
      ...Array.from({ length: 17 }, (_, idx) => makeNode(`sub-${idx}`, 'topic-1', 3)),
    ];

    expect(nodes.length).toBe(21);
    expect(getInitialCollapsedIds(nodes)).toEqual(new Set(['unit-1', 'topic-1']));
  });
});

describe('computeMindMapLayout', () => {
  it('hides descendants of collapsed nodes and positions columns left-to-right', () => {
    const nodes = [
      makeNode('root', null, 0, 'OS'),
      makeNode('u1', 'root', 1, 'Processes'),
      makeNode('t1', 'u1', 2, 'Scheduling'),
      makeNode('u2', 'root', 1, 'Memory'),
    ];
    const sticky: StickyNote = {
      id: 's1',
      folderId: 'f1',
      nodeId: 'u1',
      content: 'Exam topic',
      color: 'yellow',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const layout = computeMindMapLayout(
      nodes,
      new Set(['u1']),
      new Set(['u2']),
      'u1',
      new Map([['u1', [sticky]]]),
      'u1',
      vi.fn(),
      vi.fn(),
      vi.fn(),
    );

    expect(Array.from(layout.visibleIds)).toEqual(['root', 'u1', 'u2']);
    expect(layout.maxDepth).toBe(1);

    const byId = new Map(layout.nodes.map((n) => [n.id, n]));
    expect(byId.get('root')?.position.x).toBe(0);
    expect(byId.get('u1')!.position.x).toBeGreaterThan(byId.get('root')!.position.x);
    expect(byId.get('u1')?.zIndex).toBe(1000);
    expect(byId.get('u1')?.data).toMatchObject({
      hasChildren: true,
      childCount: 1,
      isCollapsed: true,
      isSelected: true,
      isNotePopoverOpen: true,
      notes: [sticky],
    });
    expect(byId.get('root')?.ariaLabel).toBe('OS, expanded');
    expect(byId.get('u1')?.ariaLabel).toBe('Processes, collapsed');
    expect(byId.get('u2')?.ariaLabel).toBe('Memory');
    expect(byId.get('u2')?.className).toContain('focus-visible:ring-');
    expect(byId.get('u2')?.data.isCompleted).toBe(true);
    expect(byId.get('u2')?.zIndex).toBe(1);
  });

  it('treats nodes with missing parents as roots and stacks roots vertically', () => {
    const nodes = [
      makeNode('root-1', null, 0),
      makeNode('orphan', 'deleted-parent', 1),
    ];

    const layout = computeMindMapLayout(
      nodes,
      new Set(),
      new Set(),
      null,
      new Map(),
      null,
      vi.fn(),
      vi.fn(),
      vi.fn(),
    );

    expect(layout.nodes.map((n) => n.id)).toEqual(['root-1', 'orphan']);
    expect(layout.nodes[0].position.x).toBe(0);
    expect(layout.nodes[1].position.x).toBe(0);
    expect(layout.nodes[1].position.y).toBeGreaterThan(layout.nodes[0].position.y);
  });
});
