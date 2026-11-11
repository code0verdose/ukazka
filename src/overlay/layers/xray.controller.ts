import { createFrameLoop } from '../inspect/frame-loop.service';
import type { OverlayContext } from '../shell/overlay-context.types';
import { viewportSize } from '../shell/styles.util';
import { XRAY_REFRESH_MS } from './layers.constant';
import type { XrayScene } from './xray.types';
import { createXrayView, type XrayColors, type XrayView } from './xray.view';
import { collectXrayScene, placeItems, remeasureItem } from './xray-collect.util';
import { planXray } from './xray-plan.util';

export interface XrayController {
  destroy(): void;
}

/** A refresh may take this many times its own duration of the main thread at most. */
const REFRESH_COST_FACTOR = 8;

function readColors(ctx: OverlayContext): XrayColors {
  const style = getComputedStyle(ctx.host);
  const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    accent: ctx.config.accent,
    background: token('--uk-bg', '#1b1c1f'),
    text: token('--uk-text', '#ececee'),
    mono: token('--uk-mono', 'ui-monospace, Menlo, monospace'),
  };
}

/**
 * Draws the page x-ray while `xray` is set and the mode is on. Collecting the elements reads layout
 * for all of them, so it happens only when the page changes (DOM, resize, loads); scrolling just
 * shifts the remembered rectangles, and a nested scroller re-reads only its own contents. With the
 * x-ray off nothing is observed, listened to or scheduled.
 */
export function createXrayController(ctx: OverlayContext): XrayController {
  const { store } = ctx;
  let stopRun: (() => void) | null = null;

  function start(): () => void {
    const view: XrayView = createXrayView(ctx.layers.canvas, readColors(ctx));
    let scene: XrayScene = collectXrayScene(ctx.isOverlayNode);
    let remeasureAll = false;
    const scrolled = new Set<Element>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastCollectMs = 0;

    function frame(): boolean {
      // --- reads ---
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      const viewport = viewportSize();
      const density = window.devicePixelRatio || 1;
      const { items, indexOf, live } = scene;
      if (remeasureAll) {
        for (const item of items) remeasureItem(item, scrollX, scrollY);
      } else {
        if (scrolled.size > 0) {
          for (const item of items) {
            for (const container of scrolled) {
              if (container.contains(item.element)) remeasureItem(item, scrollX, scrollY);
            }
          }
        }
        for (const index of live)
          remeasureItem(items[index] as (typeof items)[number], scrollX, scrollY);
      }
      remeasureAll = false;
      scrolled.clear();

      // --- compute ---
      placeItems(items, scrollX, scrollY);
      let target: Element | null = store.get().hovered;
      while (target && !indexOf.has(target)) target = target.parentElement;
      const commands = planXray(items, {
        viewport,
        highlight: target ? (indexOf.get(target) as number) : -1,
      });

      // --- writes ---
      view.resize(viewport.width, viewport.height, density);
      view.draw(commands);
      return false;
    }

    const loop = createFrameLoop(frame);

    function recollect(): void {
      const began = performance.now();
      scene = collectXrayScene(ctx.isOverlayNode);
      lastCollectMs = performance.now() - began;
      remeasureAll = false;
      scrolled.clear();
    }

    /** Collects once after a quiet-enough moment; frequent changes cannot starve the page. */
    function scheduleCollect(): void {
      if (timer !== undefined) return;
      const delay = Math.max(XRAY_REFRESH_MS, lastCollectMs * REFRESH_COST_FACTOR);
      timer = setTimeout(() => {
        timer = undefined;
        recollect();
        loop.request();
      }, delay);
    }

    function onScroll(event: Event): void {
      const origin = event.target;
      if (origin instanceof Element) scrolled.add(origin);
      loop.request();
    }
    function onResize(): void {
      remeasureAll = true;
      scheduleCollect();
      loop.request();
    }
    const onPageChange = () => scheduleCollect();
    // The overlay's own transitions (the highlight gliding) must not make the page be measured again.
    const onPageEvent = (event: Event) => {
      if (event.target instanceof Node && ctx.isOverlayNode(event.target)) return;
      scheduleCollect();
    };

    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    for (const type of ['load', 'transitionend', 'animationend']) {
      window.addEventListener(type, onPageEvent, { capture: true, passive: true });
    }

    const mutations = new MutationObserver((records) => {
      if (records.some((record) => !ctx.isOverlayNode(record.target))) scheduleCollect();
    });
    mutations.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open'],
    });
    const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(onPageChange) : null;
    sizes?.observe(document.documentElement);

    const stopStore = store.subscribe((state, prev) => {
      if (state.hovered !== prev.hovered) loop.request();
    });
    loop.request();

    return () => {
      loop.stop();
      clearTimeout(timer);
      stopStore();
      mutations.disconnect();
      sizes?.disconnect();
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onResize);
      for (const type of ['load', 'transitionend', 'animationend']) {
        window.removeEventListener(type, onPageEvent, { capture: true });
      }
      view.destroy();
    };
  }

  function sync(): void {
    const { xray, mode } = store.get();
    const wanted = xray && mode !== 'off';
    if (wanted && !stopRun) stopRun = start();
    else if (!wanted && stopRun) {
      stopRun();
      stopRun = null;
    }
  }

  const stopStore = store.subscribe(sync);
  sync();

  return {
    destroy() {
      stopStore();
      stopRun?.();
      stopRun = null;
    },
  };
}
