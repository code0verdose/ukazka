import { setupInspect } from '../inspect';
import { setupLayers } from '../layers';
import { setupNotes } from '../notes';
import { mountDock } from './dock.view';
import { attachKeyboard } from './keyboard.controller';
import { createOverlayContext } from './overlay-context.service';
import type { BootOptions, OverlayHandle } from './overlay-context.types';
import { registerToggles } from './toggles.controller';

/**
 * Mounts the overlay: host element, Shadow DOM, toolbar, keyboard and the feature modules. Does not
 * look at the page's host name; the caller decides whether the overlay may run here.
 */
export function boot(options: BootOptions): OverlayHandle {
  const bundle = createOverlayContext(options);
  const { ctx } = bundle;

  mountDock(bundle);
  attachKeyboard(bundle);
  registerToggles(ctx);
  setupInspect(ctx);
  setupLayers(ctx);
  setupNotes(ctx);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      bundle.destroy();
    },
  };
}
