import { createFrameLoop } from '../shell/frame-loop.service';
import type { OverlayContext } from '../shell/overlay-context.types';
import { mountBreadcrumbs } from './breadcrumbs.view';
import { createHighlightView } from './highlight.view';
import { createInspectController } from './inspect.controller';
import { INSPECT_STRINGS } from './inspect.strings.constant';
import { INSPECT_CSS } from './inspect.styles';
import { createTracker } from './tracker.controller';

/**
 * Debug mode: element picking, the smooth highlight, breadcrumbs, depth navigation, pause.
 * Writes `hovered` and `selected` to the store and emits `pick`; everything else reacts to those.
 */
export function setupInspect(ctx: OverlayContext): void {
  ctx.addStyles(INSPECT_CSS);

  const view = createHighlightView(ctx.layers.highlight);
  let loop: ReturnType<typeof createFrameLoop> | null = null;
  const requestFrame = () => loop?.request();

  const tracker = createTracker(ctx, view, requestFrame);
  const controller = createInspectController(ctx, requestFrame);
  loop = createFrameLoop(() => {
    controller.flushPointer();
    return tracker.frame();
  });

  // Every change of mode or target is drawn in the next frame; the loop sleeps when nothing is shown.
  const stopStore = ctx.store.subscribe(() => requestFrame());

  mountBreadcrumbs(ctx);

  ctx.onDestroy(
    ctx.toolbar.add({
      id: 'select',
      label: INSPECT_STRINGS.select,
      icon: 'cursor',
      order: 10,
      pressed: (state) => state.mode === 'inspect',
      onClick: () => ctx.store.set({ mode: 'inspect' }),
    }),
  );

  const togglePause = () => {
    const { mode } = ctx.store.get();
    if (mode === 'off') return;
    ctx.store.set({ mode: mode === 'paused' ? 'inspect' : 'paused' });
  };
  ctx.onDestroy(
    ctx.toolbar.add({
      id: 'pause',
      label: INSPECT_STRINGS.pause,
      icon: 'pause',
      pressedIcon: 'play',
      hint: 'P',
      order: 50,
      pressed: (state) => state.mode === 'paused',
      onClick: togglePause,
    }),
  );
  ctx.onDestroy(
    ctx.keys.add({
      code: 'KeyP',
      when: (state) => state.mode !== 'off',
      run: () => {
        togglePause();
        return true;
      },
    }),
  );

  ctx.onDestroy(() => {
    stopStore();
    loop?.stop();
    controller.destroy();
    tracker.destroy();
  });
}
