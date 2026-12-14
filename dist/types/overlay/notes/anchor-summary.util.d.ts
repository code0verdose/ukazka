import type { Anchor } from '../../shared';
export interface AnchorSummary {
    /** Component name, or the label of the element when no component is known. */
    name: string;
    /** "src/card.tsx:12" when the build plugin left a source position. */
    place: string | null;
}
export declare function anchorSummary(anchor: Anchor): AnchorSummary;
