import type { BootOptions, OverlayHandle } from './overlay-context.types';
/**
 * Mounts the overlay: host element, Shadow DOM, toolbar, keyboard and the feature modules. Does not
 * look at the page's host name; the caller decides whether the overlay may run here.
 */
export declare function boot(options: BootOptions): OverlayHandle;
