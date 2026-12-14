import type { OverlayContext } from '../shell/overlay-context.types';
export interface LayersPanelController {
    destroy(): void;
}
/**
 * The layers panel: a lazily built, virtualized tree of the page tied to the store in both
 * directions. The page is watched only while the panel is open.
 */
export declare function createLayersPanelController(ctx: OverlayContext): LayersPanelController;
