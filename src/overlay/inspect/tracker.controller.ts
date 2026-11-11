import { componentChain, displayComponent, elementLabel } from '../anchor';
import { SIZES } from '../shell/metrics.constant';
import type { Box, OverlayContext, Size } from '../shell/overlay-context.types';
import { type BoxMetrics, readBoxMetrics, sameBox, toBox } from './box-metrics.util';
import type { ChipContent, HighlightView } from './highlight.view';
import { INSPECT_STRINGS } from './inspect.strings.constant';

export interface Tracker {
  /** One animation frame of work: reads first, then writes. Returns true while something is shown. */
  frame(): boolean;
  destroy(): void;
}

interface HoverCache {
  element: Element;
  rect: Box;
  metrics: BoxMetrics;
}

interface ChipCache {
  element: Element;
  label: string;
  component: string | null;
}

type ChipSide = 'top' | 'bottom';

/** Whether the boxes share an area; touching edges do not count. */
function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function formatSize(rect: Box): string {
  const { sizeSeparator } = INSPECT_STRINGS;
  return `${Math.round(rect.width)} ${sizeSeparator} ${Math.round(rect.height)}`;
}

/**
 * Keeps the highlight glued to the page. It follows scrolls, resizes and layout shifts by reading the
 * geometry every frame while there is something to show; `scroll`, `resize` and a ResizeObserver on
 * the targets only wake the loop and refresh the cached computed styles.
 */
export function createTracker(
  ctx: OverlayContext,
  view: HighlightView,
  requestFrame: () => void,
): Tracker {
  const { store } = ctx;
  let hoverCache: HoverCache | null = null;
  let chipCache: ChipCache | null = null;
  let chipSide: ChipSide = 'top';
  let lastHovered: Element | null = null;
  let observed: [Element | null, Element | null] = [null, null];
  let dirty = true;

  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          dirty = true;
          requestFrame();
        })
      : null;

  function wake(): void {
    dirty = true;
    requestFrame();
  }

  window.addEventListener('scroll', wake, { capture: true, passive: true });
  window.addEventListener('resize', wake, { passive: true });

  function observe(hovered: Element | null, selected: Element | null): void {
    if (!observer || (observed[0] === hovered && observed[1] === selected)) return;
    observer.disconnect();
    if (hovered) observer.observe(hovered);
    if (selected && selected !== hovered) observer.observe(selected);
    observed = [hovered, selected];
  }

  function chipContent(element: Element, rect: Box): ChipContent {
    if (chipCache?.element !== element) {
      chipCache = {
        element,
        label: elementLabel(element),
        component: displayComponent(componentChain(element)),
      };
    }
    return { label: chipCache.label, component: chipCache.component, size: formatSize(rect) };
  }

  function frame(): boolean {
    const state = store.get();

    // A target removed from the page cannot be drawn; drop it.
    if (state.hovered && !state.hovered.isConnected) store.set({ hovered: null });
    if (state.selected && !state.selected.isConnected) store.set({ selected: null });
    const { hovered, selected, mode } = store.get();

    // --- reads ---
    const hoverRect = hovered ? toBox(hovered.getBoundingClientRect()) : null;
    if (hovered && hoverRect) {
      if (hoverCache?.element !== hovered || dirty || !sameBox(hoverCache.rect, hoverRect)) {
        hoverCache = { element: hovered, rect: hoverRect, metrics: readBoxMetrics(hovered) };
      }
    }
    const parentElement = hovered?.parentElement ?? null;
    const parentRect =
      parentElement && parentElement !== document.documentElement
        ? toBox(parentElement.getBoundingClientRect())
        : null;
    const selectedRect = selected ? toBox(selected.getBoundingClientRect()) : null;
    dirty = false;

    // --- compute ---
    const hoverFrame =
      hovered && hoverRect && hoverCache
        ? {
            rect: hoverRect,
            metrics: hoverCache.metrics,
            parent: parentRect,
            chip: chipContent(hovered, hoverRect),
          }
        : null;
    const animate = hovered !== null && lastHovered !== null && hovered !== lastHovered;
    const placeChip = (size: Size) => {
      // An element scrolled out of the free area has nothing to label; do not park the chip at the edge.
      if (hoverRect && !overlaps(hoverRect, ctx.freeArea())) return null;
      const prefer: ChipSide[] = chipSide === 'top' ? ['top', 'bottom'] : ['bottom', 'top'];
      const placement = ctx.place(hoverRect ?? { x: 0, y: 0, width: 0, height: 0 }, size, prefer, {
        gap: SIZES.chipGap,
        margin: SIZES.chipMargin,
        fallback: 'inside',
      });
      // Stick to the chosen side until it stops fitting, so the chip does not flip at the edge.
      if (placement.side === 'top' || placement.side === 'bottom') chipSide = placement.side;
      return { x: placement.x, y: placement.y };
    };

    // --- writes ---
    view.render({ hover: hoverFrame, selected: selectedRect, animate, placeChip });
    observe(hovered, selected);
    lastHovered = hovered;

    return mode !== 'off' && (hovered !== null || selected !== null);
  }

  return {
    frame,
    destroy() {
      window.removeEventListener('scroll', wake, { capture: true });
      window.removeEventListener('resize', wake);
      observer?.disconnect();
    },
  };
}
