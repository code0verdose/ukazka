import type { RowContent } from './layer-row.util';
import type { TreeRow } from './layer-tree.service';
export interface PaintInput {
    rows: readonly TreeRow[];
    /** Window of rows to render, `end` exclusive. */
    start: number;
    end: number;
    active: Element | null;
    /** Row index of `active`, -1 when it has none. */
    activeIndex: number;
    selected: Element | null;
    hovered: Element | null;
    describe(row: TreeRow): RowContent;
}
export interface PanelView {
    readonly element: HTMLElement;
    /** The scrolling box; the tree inside it is as tall as the whole list. */
    readonly scroller: HTMLElement;
    readonly tree: HTMLElement;
    readonly closeButton: HTMLButtonElement;
    setOpen(open: boolean): void;
    setEmpty(empty: boolean): void;
    /** Reconciles the rendered rows with the window; rows leaving it are removed. */
    paint(input: PaintInput): void;
    /** The page element of the row that contains the event target. */
    elementAt(target: EventTarget | null): Element | null;
    isTwisty(target: EventTarget | null): boolean;
    markHover(element: Element | null): void;
    markActive(element: Element | null): void;
    focusRow(element: Element): void;
    hasFocus(): boolean;
    clear(): void;
}
/** The panel: a heading with a close button, then a scroller holding the virtualized tree. */
export declare function createPanelView(layer: HTMLElement): PanelView;
