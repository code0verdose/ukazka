import type { Anchor } from '../../shared';
/**
 * Finds the anchored element on the current page, or null when it is gone. Tries, in order: the source
 * location with its index, the selector, the ancestor path checked against the element's text.
 */
export declare function resolveAnchor(anchor: Anchor, root?: ParentNode): Element | null;
