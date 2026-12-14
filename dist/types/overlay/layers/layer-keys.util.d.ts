import type { TreeRow } from './layer-tree.service';
export type TreeKeyAction = {
    kind: 'focus';
    index: number;
} | {
    kind: 'expand';
    index: number;
} | {
    kind: 'collapse';
    index: number;
};
/** What a key does in a `role="tree"`, given the rows and the row that has focus. Pure. */
export declare function treeKeyAction(code: string, rows: readonly TreeRow[], active: number): TreeKeyAction | null;
