import type { OverlayContext } from '../shell/overlay-context.types';
export interface InspectController {
    /** Resolves the pending pointer position, at most one hit test per frame. Call at frame start. */
    flushPointer(): void;
    destroy(): void;
}
/**
 * Debug mode behavior: swallows page events in the capture phase, tracks the element under the
 * cursor, and moves through the DOM with the keyboard. It only changes `ctx.store`; drawing is done
 * elsewhere.
 */
export declare function createInspectController(ctx: OverlayContext, requestFrame: () => void): InspectController;
