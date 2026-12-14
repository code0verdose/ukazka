export interface Step {
    element: Element;
    /** Elements passed on the way up, nearest last; `goDown` consumes it. */
    path: Element[];
}
/** Parent of the element; the walk ends at body. */
export declare function goUp(current: Element, path: readonly Element[]): Step | null;
/** Back down the path walked up, otherwise the first selectable child. */
export declare function goDown(current: Element, path: readonly Element[]): Step | null;
/** Next (1) or previous (-1) selectable sibling, without wrapping. */
export declare function goSibling(current: Element, direction: 1 | -1): Element | null;
