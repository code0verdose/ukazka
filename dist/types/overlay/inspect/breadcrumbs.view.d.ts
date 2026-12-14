import type { OverlayContext } from '../shell/overlay-context.types';
/**
 * Strip at the bottom of the screen: ancestors of the hovered or selected element. Hovering a crumb
 * previews its element, clicking selects it. The chain keeps the deeper crumbs the developer walked
 * up from, so going back down stays one click.
 */
export declare function mountBreadcrumbs(ctx: OverlayContext): void;
