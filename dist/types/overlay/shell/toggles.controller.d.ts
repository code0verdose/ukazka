import type { OverlayContext } from './overlay-context.types';
/**
 * X, L and N and their toolbar buttons only flip state (`xray`, `panel`); the modules that draw
 * the x-ray, the layer tree and the notes panel react to that state.
 */
export declare function registerToggles(ctx: OverlayContext): void;
