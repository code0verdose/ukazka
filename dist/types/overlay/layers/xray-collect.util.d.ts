import type { XrayItem, XrayScene } from './xray.types';
/**
 * Measures the visible elements of the page, parents before children. Elements that are not
 * rendered, have no size or are service tags are left out; so is everything inside `display:none`
 * and `opacity:0`. An svg counts as one element. Reads layout, so call it outside the frame loop.
 */
export declare function collectXrayScene(isOverlayNode: (node: Node) => boolean, limit?: number): XrayScene;
/** Reads the element's rectangle again and remembers the scroll position it was read at. */
export declare function remeasureItem(item: XrayItem, scrollX: number, scrollY: number): void;
/**
 * Moves the page items by how far the document scrolled since they were measured, so a scroll
 * costs arithmetic instead of a layout read per element. Fixed items stay; sticky ones are
 * measured by the caller.
 */
export declare function placeItems(items: readonly XrayItem[], scrollX: number, scrollY: number): void;
