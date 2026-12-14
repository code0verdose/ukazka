import type { OverlayContext } from '../shell/overlay-context.types';
import type { HighlightView } from './highlight.view';
export interface Tracker {
    /** One animation frame of work: reads first, then writes. Returns true while something is shown. */
    frame(): boolean;
    destroy(): void;
}
/**
 * Keeps the highlight glued to the page. It follows scrolls, resizes and layout shifts by reading the
 * geometry every frame while there is something to show; `scroll`, `resize` and a ResizeObserver on
 * the targets only wake the loop and refresh the cached computed styles.
 */
export declare function createTracker(ctx: OverlayContext, view: HighlightView, requestFrame: () => void): Tracker;
