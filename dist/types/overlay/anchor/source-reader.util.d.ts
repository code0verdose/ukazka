import { type SourceLoc } from '../../shared';
/** Source location from the element's own attribute (build plugin or Astro dev mode), if it has one. */
export declare function readSource(element: Element): SourceLoc | null;
/** Source of the closest ancestor that has one, with the number of steps up to it. */
export declare function findNearestSource(element: Element): (SourceLoc & {
    distance: number;
}) | null;
/** All page elements whose own source equals `source`, in document order. */
export declare function findSourceElements(root: ParentNode, source: SourceLoc): Element[];
/** Zero-based position among elements sharing the source (list rows); undefined when the source is unique. */
export declare function sourceIndexOf(element: Element): number | undefined;
