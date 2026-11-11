import type { TreeRow } from './layer-tree.service';

export type TreeKeyAction =
  | { kind: 'focus'; index: number }
  | { kind: 'expand'; index: number }
  | { kind: 'collapse'; index: number };

/** What a key does in a `role="tree"`, given the rows and the row that has focus. Pure. */
export function treeKeyAction(
  code: string,
  rows: readonly TreeRow[],
  active: number,
): TreeKeyAction | null {
  const row = rows[active];
  if (!row) return null;
  const focus = (index: number): TreeKeyAction | null =>
    index >= 0 && index < rows.length && index !== active ? { kind: 'focus', index } : null;

  switch (code) {
    case 'ArrowDown':
      return focus(active + 1);
    case 'ArrowUp':
      return focus(active - 1);
    case 'Home':
      return focus(0);
    case 'End':
      return focus(rows.length - 1);
    case 'ArrowRight':
      if (!row.hasChildren) return null;
      return row.expanded ? focus(active + 1) : { kind: 'expand', index: active };
    case 'ArrowLeft':
      if (row.expanded) return { kind: 'collapse', index: active };
      return row.parentIndex >= 0 ? focus(row.parentIndex) : null;
    default:
      return null;
  }
}
