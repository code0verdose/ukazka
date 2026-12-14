import type { Box } from '../shell/overlay-context.types';
export interface Sides {
    top: number;
    right: number;
    bottom: number;
    left: number;
}
export interface BoxMetrics {
    margin: Sides;
    padding: Sides;
    border: Sides;
}
/** Margin, padding and border widths of an element. Negative margins draw nothing, so they read as 0. */
export declare function readBoxMetrics(element: Element, getStyle?: (el: Element) => CSSStyleDeclaration): BoxMetrics;
export declare function expandBox(box: Box, by: Sides): Box;
export declare function insetBox(box: Box, by: Sides): Box;
export declare function sameBox(a: Box | null, b: Box | null): boolean;
export declare function toBox(rect: DOMRect): Box;
