// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeNode } from '@knowledge-vault/shared';
import { computeMindMapLayout } from './graphLayout';
import {
  buildGraphTree,
  findVisibleNodeId,
  getArrowAction,
  useGraphKeyboardNav,
} from './useGraphKeyboardNav';

function makeNode(id: string, parentNodeId: string | null, level: number): KnowledgeNode {
  return {
    id,
    parentNodeId,
    label: id,
    type: 'topic',
    level,
    summary: '',
    keywords: [],
    references: [],
  };
}

// root ─┬─ u1 ─┬─ t1
//       │      └─ t2
//       ├─ u2
//       └─ u3
// orphan (unknown parent, so a second root); loop-a <-> loop-b is never drawn.
const NODES = [
  makeNode('root', null, 0),
  makeNode('u1', 'root', 1),
  makeNode('t1', 'u1', 2),
  makeNode('t2', 'u1', 2),
  makeNode('u2', 'root', 1),
  makeNode('u3', 'root', 1),
  makeNode('orphan', 'deleted-parent', 1),
  makeNode('loop-a', 'loop-b', 1),
  makeNode('loop-b', 'loop-a', 1),
];

function getVisibleIds(collapsedIds: Set<string>) {
  return computeMindMapLayout(
    NODES, collapsedIds, new Set(), null, new Map(), null, vi.fn(), vi.fn(), vi.fn(),
  ).visibleIds;
}

const tree = buildGraphTree(NODES);

describe('getArrowAction', () => {
  const none = new Set<string>();
  const select = (id: string) => ({ type: 'select', id });

  it.each([
    ['root: Left does nothing', 'ArrowLeft', 'root', null],
    ['child: Left goes to the parent', 'ArrowLeft', 't2', select('u1')],
    ['expanded: Right goes to the first child', 'ArrowRight', 'u1', select('t1')],
    ['leaf: Right does nothing', 'ArrowRight', 't1', null],
    ['Down goes to the next sibling', 'ArrowDown', 'u1', select('u2')],
    ['Up goes to the previous sibling', 'ArrowUp', 'u3', select('u2')],
    ['first sibling: Up stops', 'ArrowUp', 'u1', null],
    ['last sibling: Down stops', 'ArrowDown', 'u3', null],
    ['orphan is a root: Left does nothing', 'ArrowLeft', 'orphan', null],
    ['roots are siblings: Down', 'ArrowDown', 'root', select('orphan')],
    ['roots are siblings: Up', 'ArrowUp', 'orphan', select('root')],
    ['nothing current: selects the first root', 'ArrowUp', null, select('root')],
  ])('%s', (_name, key, currentId, expected) => {
    expect(getArrowAction(key, currentId, tree, none)).toEqual(expected);
  });

  it('expands a collapsed node before entering it', () => {
    expect(getArrowAction('ArrowRight', 'u1', tree, new Set(['u1']))).toEqual({
      type: 'expand',
      id: 'u1',
    });
  });

  it('does nothing in an empty graph', () => {
    expect(getArrowAction('ArrowDown', null, buildGraphTree([]), none)).toBeNull();
  });
});

describe('findVisibleNodeId', () => {
  it('returns a drawn node itself and climbs from a hidden one to its nearest drawn ancestor', () => {
    expect(findVisibleNodeId('t1', tree, getVisibleIds(new Set()))).toBe('t1');
    expect(findVisibleNodeId('t1', tree, getVisibleIds(new Set(['u1'])))).toBe('u1');
    expect(findVisibleNodeId('t1', tree, getVisibleIds(new Set(['u1', 'root'])))).toBe('root');
  });

  it('returns null for parent cycles, unknown ids and no id', () => {
    const visibleIds = getVisibleIds(new Set());
    expect(findVisibleNodeId('loop-a', tree, visibleIds)).toBeNull();
    expect(findVisibleNodeId('missing', tree, visibleIds)).toBeNull();
    expect(findVisibleNodeId(null, tree, visibleIds)).toBeNull();
  });
});

describe('useGraphKeyboardNav', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onSelect = vi.fn();
  const onToggleCollapse = vi.fn();
  const onOpenDetails = vi.fn();
  const onClosePopovers = vi.fn();

  interface HarnessProps {
    selectedNodeId?: string | null;
    collapsed?: string[];
    isPopoverOpen?: boolean;
  }

  function Harness({ selectedNodeId = null, collapsed = [], isPopoverOpen = false }: HarnessProps) {
    const collapsedIds = new Set(collapsed);
    const visibleIds = getVisibleIds(collapsedIds);
    const onKeyDown = useGraphKeyboardNav({
      nodes: NODES,
      collapsedIds,
      visibleIds,
      selectedNodeId,
      isPopoverOpen,
      onSelect,
      onToggleCollapse,
      onOpenDetails,
      onClosePopovers,
    });
    return (
      <div id="canvas" tabIndex={-1} onKeyDown={onKeyDown}>
        {Array.from(visibleIds, (id) => (
          <div key={id} className="react-flow__node" data-id={id} tabIndex={0}>
            <button type="button">toggle</button>
          </div>
        ))}
        <a href="#x">link</a>
        <input />
        <textarea />
        <select />
        <div contentEditable="true" suppressContentEditableWarning>
          <span>editable</span>
        </div>
      </div>
    );
  }

  const render = (props: HarnessProps = {}) => act(() => root.render(<Harness {...props} />));
  const nodeEl = (id: string) =>
    container.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)!;

  /** Dispatches a keydown and returns whether the handler called preventDefault. */
  function press(key: string, target: string | Element = '#canvas', init: KeyboardEventInit = {}) {
    const el = typeof target === 'string' ? container.querySelector(target)! : target;
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    act(() => {
      el.dispatchEvent(event);
    });
    return event.defaultPrevented;
  }

  function expectNothingCalled() {
    for (const fn of [onSelect, onToggleCollapse, onOpenDetails, onClosePopovers]) {
      expect(fn).not.toHaveBeenCalled();
    }
  }

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it.each([
    ['ArrowLeft', 'root'],
    ['ArrowRight', 't1'],
    ['ArrowDown', 'u2'],
  ])('%s selects the new node and moves focus to it', (key, expected) => {
    render({ selectedNodeId: 'u1' });
    const focus = vi.spyOn(nodeEl(expected), 'focus');
    expect(press(key)).toBe(true);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(expected);
    expect(document.activeElement).toBe(nodeEl(expected));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('starts from the focused node rather than the selected one', () => {
    render({ selectedNodeId: 'u1' });
    press('ArrowUp', nodeEl('u3'));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('u2');
  });

  it('starts from the nearest drawn ancestor when the selected node is hidden', () => {
    render({ selectedNodeId: 't1', collapsed: ['u1'] });
    press('ArrowDown');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('u2');
  });

  it('selects the first root after the selection was cleared', () => {
    render({ selectedNodeId: null });
    press('ArrowDown');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('root');
  });

  it('expands with Right, + and = and collapses with - and _', () => {
    render({ selectedNodeId: 'u1', collapsed: ['u1'] });
    for (const key of ['ArrowRight', '+', '=']) expect(press(key)).toBe(true);
    expect(onToggleCollapse.mock.calls).toEqual([['u1'], ['u1'], ['u1']]);

    onToggleCollapse.mockClear();
    render({ selectedNodeId: 'u1' });
    for (const key of ['-', '_']) expect(press(key)).toBe(true);
    expect(onToggleCollapse.mock.calls).toEqual([['u1'], ['u1']]);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('leaves keys alone when nothing would change', () => {
    render({ selectedNodeId: 'u1', collapsed: ['u1'] });
    expect(press('-')).toBe(false);
    expect(press('ArrowUp')).toBe(false);
    expect(press('a')).toBe(false);
    expect(press('Tab')).toBe(false);
    render({ selectedNodeId: 'u1' });
    expect(press('+')).toBe(false);
    render({ selectedNodeId: 'u2' });
    expect(press('+')).toBe(false);
    expect(press('-')).toBe(false);
    render({ selectedNodeId: null });
    expect(press('+')).toBe(false);
    expect(press('Enter')).toBe(false);
    expect(press('Escape')).toBe(false);
    expectNothingCalled();
  });

  it('opens the details of the focused node with Enter and Space', () => {
    render({ selectedNodeId: 'u1' });
    expect(press('Enter', nodeEl('u3'))).toBe(true);
    expect(press(' ', nodeEl('u3'))).toBe(true);
    expect(onOpenDetails.mock.calls).toEqual([['u3'], ['u3']]);
  });

  it('lets Enter and Space click buttons and links', () => {
    render({ selectedNodeId: 'u1' });
    for (const target of ['.react-flow__node button', 'a']) {
      expect(press('Enter', target)).toBe(false);
      expect(press(' ', target)).toBe(false);
    }
    expectNothingCalled();
  });

  it('Escape closes an open popover first and clears the selection only after that', () => {
    render({ selectedNodeId: 'u1', isPopoverOpen: true });
    const button = nodeEl('u1').querySelector('button')!;
    button.focus();
    expect(press('Escape', button)).toBe(true);
    expect(onClosePopovers).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(nodeEl('u1'));

    render({ selectedNodeId: 'u1' });
    expect(press('Escape')).toBe(true);
    expect(onClosePopovers).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(null);
  });

  it.each(['input', 'textarea', 'select', '[contenteditable] span'])(
    'ignores keys typed in %s',
    (selector) => {
      render({ selectedNodeId: 'u1', isPopoverOpen: true });
      for (const key of ['ArrowLeft', 'ArrowDown', '-', 'Enter', ' ', 'Escape']) {
        expect(press(key, selector)).toBe(false);
      }
      expectNothingCalled();
    },
  );

  it('ignores Ctrl, Meta and Alt combinations', () => {
    render({ selectedNodeId: 'u1' });
    for (const key of ['l', 'r', '+', '=', '-', 'ArrowLeft', 'Enter', 'Escape']) {
      expect(press(key, '#canvas', { ctrlKey: true })).toBe(false);
      expect(press(key, '#canvas', { metaKey: true })).toBe(false);
      expect(press(key, '#canvas', { altKey: true })).toBe(false);
    }
    expectNothingCalled();
  });

  it('ignores IME composition and events something else already handled', () => {
    render({ selectedNodeId: 'u1' });
    expect(press('ArrowLeft', '#canvas', { isComposing: true })).toBe(false);
    nodeEl('u1').addEventListener('keydown', (e) => e.preventDefault());
    press('ArrowLeft', nodeEl('u1'));
    expectNothingCalled();
  });

  it('ignores every key while a modal is open', () => {
    render({ selectedNodeId: 'u1', isPopoverOpen: true });
    const modal = document.createElement('div');
    modal.setAttribute('aria-modal', 'true');
    document.body.appendChild(modal);
    try {
      for (const key of ['ArrowLeft', '-', 'Enter', 'Escape']) expect(press(key)).toBe(false);
    } finally {
      modal.remove();
    }
    expectNothingCalled();
  });
});
