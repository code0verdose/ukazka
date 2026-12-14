export interface TreeRow {
    element: Element;
    depth: number;
    hasChildren: boolean;
    expanded: boolean;
    /** Index of the parent's row, -1 for the root. */
    parentIndex: number;
    /** 1-based position among the shown siblings and their number, for `aria-posinset`/`aria-setsize`. */
    posInSet: number;
    setSize: number;
}
export interface LayerTreeOptions {
    root: Element;
    /** Whether an element belongs in the tree (service tags and overlay nodes do not). */
    accept(element: Element): boolean;
}
export interface LayerTree {
    /** Flat list of the rows that are shown. The same array until the tree changes. */
    rows(): readonly TreeRow[];
    indexOf(element: Element): number;
    isExpanded(element: Element): boolean;
    expand(element: Element): void;
    collapse(element: Element): void;
    toggle(element: Element): void;
    /**
     * Opens the ancestors of the element so it has a row. An element that has none (inside an svg, or
     * a service tag) resolves to the nearest ancestor that does. Returns that row's index, -1 when the
     * element is not under the root.
     */
    reveal(element: Element): number;
    /** Re-reads the page after DOM changes; opened nodes that are still there stay opened. */
    refresh(): void;
}
/**
 * The tree model behind the layers panel. Children of a node are read only when it opens, so a
 * page with thousands of elements costs nothing until the developer goes there.
 */
export declare function createLayerTree({ root, accept }: LayerTreeOptions): LayerTree;
