import type { OverlayContext } from '../shell/overlay-context.types';
export interface XrayController {
    destroy(): void;
}
/**
 * Draws the page x-ray while `xray` is set and the mode is on. Collecting the elements reads layout
 * for all of them, so it happens only when the page changes (DOM, resize, loads); scrolling just
 * shifts the remembered rectangles, and a nested scroller re-reads only its own contents. With the
 * x-ray off nothing is observed, listened to or scheduled.
 */
export declare function createXrayController(ctx: OverlayContext): XrayController;
