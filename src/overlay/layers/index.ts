import type { OverlayContext } from '../shell/overlay-context.types';
import { LAYERS_CSS } from './layers.styles';
import { createXrayController } from './xray.controller';

/** The page x-ray (`xray`) and the layer tree panel (`panel === 'layers'`). */
export function setupLayers(ctx: OverlayContext): void {
  ctx.addStyles(LAYERS_CSS);
  const xray = createXrayController(ctx);
  ctx.onDestroy(() => xray.destroy());
}
