export interface WindowInput {
    scrollTop: number;
    viewportHeight: number;
    count: number;
    rowHeight: number;
    /** Spare rows rendered on each side of the viewport. */
    overscan: number;
}
/** Range of row indexes to render, `end` exclusive. */
export declare function visibleWindow(input: WindowInput): {
    start: number;
    end: number;
};
export interface ScrollTargetInput {
    index: number;
    scrollTop: number;
    viewportHeight: number;
    count: number;
    rowHeight: number;
}
/**
 * Where to scroll so a row comes into view: null when it already is fully visible, otherwise the
 * offset that centres it, kept inside the scrollable range.
 */
export declare function scrollTargetFor(input: ScrollTargetInput): number | null;
