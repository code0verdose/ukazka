import type { BootOptions, OverlayContext, Store } from './overlay-context.types';
export interface BadgeState {
    count: number;
    review: boolean;
}
export interface ContextBundle {
    ctx: OverlayContext;
    /** Counter shown on the floating button; the dock view subscribes to it. */
    badge: Store<BadgeState>;
    /** Runs Esc handlers from the highest priority down; true when one used the press. */
    runEscape(): boolean;
    destroy(): void;
}
/** Builds the host, the shadow root, the layers and everything modules plug into. */
export declare function createOverlayContext(options: BootOptions): ContextBundle;
