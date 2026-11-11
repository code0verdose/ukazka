import type { OverlayContext } from '../shell/overlay-context.types';
import { LAYERS_CSS } from './layers.styles';
import { createLayersPanelController } from './layers-panel.controller';
import { createXrayController } from './xray.controller';

/** The page x-ray (`xray`) and the layer tree panel (`panel === 'layers'`). */
export function setupLayers(ctx: OverlayContext): void {
  ctx.addStyles(LAYERS_CSS);
  const xray = createXrayController(ctx);
  const panel = createLayersPanelController(ctx);
  ctx.onDestroy(() => {
    xray.destroy();
    panel.destroy();
  });
}
