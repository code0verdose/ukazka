import type { OverlayContext } from '../shell/overlay-context.types';
/**
 * Debug mode: element picking, the smooth highlight, breadcrumbs, depth navigation, pause.
 * Writes `hovered` and `selected` to the store and emits `pick`; everything else reacts to those.
 */
export declare function setupInspect(ctx: OverlayContext): void;
