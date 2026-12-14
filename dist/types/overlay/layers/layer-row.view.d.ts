import type { RowContent } from './layer-row.util';
import type { TreeRow } from './layer-tree.service';
export interface RowState {
    index: number;
    row: TreeRow;
    content: RowContent;
    selected: boolean;
}
export interface RowView {
    readonly el: HTMLElement;
    /** Brings the row up to date; DOM is touched only for what differs from the last call. */
    apply(state: RowState): void;
    setHover(on: boolean): void;
    /** The one row of the tree in the tab order. */
    setActive(on: boolean): void;
}
/** One row of the layer tree: guides, twisty, tag, `#id` or `.class`, component chip, leaf text. */
export declare function createRowView(): RowView;
