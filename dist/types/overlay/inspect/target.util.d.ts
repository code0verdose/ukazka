export declare function isSelectable(element: Element): boolean;
export type TargetResult = {
    kind: 'element';
    element: Element;
} | {
    kind: 'overlay';
} | {
    kind: 'none';
};
/**
 * Chooses the element for the pointer from the hit stack (topmost first). When the topmost hit is
 * the overlay itself the cursor is over its interface and the highlight should stay where it is.
 */
export declare function resolveTarget(stack: readonly Element[], isOverlayNode: (node: Node) => boolean): TargetResult;
