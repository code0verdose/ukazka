// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { treeKeyAction } from './layer-keys.util';
import type { TreeRow } from './layer-tree.service';

function row(over: Partial<TreeRow> = {}): TreeRow {
  return {
    element: document.createElement('div'),
    depth: 0,
    hasChildren: false,
    expanded: false,
    parentIndex: -1,
    posInSet: 1,
    setSize: 1,
    ...over,
  };
}

// 0 root (open) -> 1 branch (closed, has children) | 2 open node -> 3 leaf
const rows = [
  row({ hasChildren: true, expanded: true }),
  row({ depth: 1, parentIndex: 0, hasChildren: true }),
  row({ depth: 1, parentIndex: 0, hasChildren: true, expanded: true }),
  row({ depth: 2, parentIndex: 2 }),
];

describe('vertical moves', () => {
  it('goes to the next and previous row', () => {
    expect(treeKeyAction('ArrowDown', rows, 1)).toEqual({ kind: 'focus', index: 2 });
    expect(treeKeyAction('ArrowUp', rows, 2)).toEqual({ kind: 'focus', index: 1 });
  });

  it('stays at the ends', () => {
    expect(treeKeyAction('ArrowUp', rows, 0)).toBeNull();
    expect(treeKeyAction('ArrowDown', rows, 3)).toBeNull();
  });

  it('jumps to the first and last row', () => {
    expect(treeKeyAction('Home', rows, 2)).toEqual({ kind: 'focus', index: 0 });
    expect(treeKeyAction('End', rows, 1)).toEqual({ kind: 'focus', index: 3 });
  });
});

describe('ArrowRight', () => {
  it('opens a closed node', () => {
    expect(treeKeyAction('ArrowRight', rows, 1)).toEqual({ kind: 'expand', index: 1 });
  });

  it('moves to the first child of an open node', () => {
    expect(treeKeyAction('ArrowRight', rows, 2)).toEqual({ kind: 'focus', index: 3 });
  });

  it('does nothing on a leaf', () => {
    expect(treeKeyAction('ArrowRight', rows, 3)).toBeNull();
  });
});

describe('ArrowLeft', () => {
  it('closes an open node', () => {
    expect(treeKeyAction('ArrowLeft', rows, 2)).toEqual({ kind: 'collapse', index: 2 });
  });

  it('moves to the parent from a closed node or a leaf', () => {
    expect(treeKeyAction('ArrowLeft', rows, 1)).toEqual({ kind: 'focus', index: 0 });
    expect(treeKeyAction('ArrowLeft', rows, 3)).toEqual({ kind: 'focus', index: 2 });
  });

  it('does nothing at the root', () => {
    expect(treeKeyAction('ArrowLeft', [row()], 0)).toBeNull();
  });
});

describe('other keys', () => {
  it('ignores them and an empty tree', () => {
    expect(treeKeyAction('KeyA', rows, 1)).toBeNull();
    expect(treeKeyAction('ArrowDown', [], 0)).toBeNull();
  });
});
