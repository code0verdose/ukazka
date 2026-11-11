import { createFrameLoop } from '../shell/frame-loop.service';
import type { OverlayContext } from '../shell/overlay-context.types';
import { SERVICE_TAGS } from '../shell/shell.constant';
import { treeKeyAction } from './layer-keys.util';
import { describeRow, type RowContent } from './layer-row.util';
import { createLayerTree, type TreeRow } from './layer-tree.service';
import { scrollTargetFor, visibleWindow } from './layer-window.util';
import {
  OVERSCAN_ROWS,
  PANEL_SLIDE_MS,
  PANEL_WIDTH,
  ROW_HEIGHT,
  TREE_REFRESH_MS,
} from './layers.constant';
import { createPanelView } from './layers-panel.view';

export interface LayersPanelController {
  destroy(): void;
}

/** The tree never shows a bare `html` plus `body`; this many rows or fewer means an empty page. */
const EMPTY_ROW_COUNT = 2;

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The layers panel: a lazily built, virtualized tree of the page tied to the store in both
 * directions. The page is watched only while the panel is open.
 */
export function createLayersPanelController(ctx: OverlayContext): LayersPanelController {
  const { store } = ctx;
  const view = createPanelView(ctx.layers.panels);
  const tree = createLayerTree({
    root: document.documentElement,
    accept: (element) => !SERVICE_TAGS.has(element.localName) && !ctx.isOverlayNode(element),
  });
  const { scroller } = view;
  let isOpen = false;
  /** The row with the roving tab stop; the page element is the identity, so refreshes keep it. */
  let active: Element | null = null;
  const contents = new Map<Element, RowContent>();
  let stopOpen: (() => void) | null = null;
  let clearTimer: ReturnType<typeof setTimeout> | undefined;

  function describe(row: TreeRow): RowContent {
    let content = contents.get(row.element);
    if (!content) {
      content = describeRow(row.element, !row.hasChildren);
      contents.set(row.element, content);
    }
    return content;
  }

  function ensureActive(): void {
    if (active && tree.indexOf(active) >= 0) return;
    const { selected } = store.get();
    const at = selected ? tree.reveal(selected) : -1;
    active = tree.rows()[Math.max(at, 0)]?.element ?? null;
  }

  function paint(): void {
    if (!isOpen) return;
    ensureActive();
    const rows = tree.rows();
    const { start, end } = visibleWindow({
      scrollTop: scroller.scrollTop,
      viewportHeight: scroller.clientHeight,
      count: rows.length,
      rowHeight: ROW_HEIGHT,
      overscan: OVERSCAN_ROWS,
    });
    view.setEmpty(rows.length <= EMPTY_ROW_COUNT);
    view.paint({
      rows,
      start,
      end,
      active,
      activeIndex: active ? tree.indexOf(active) : -1,
      selected: store.get().selected,
      hovered: store.get().hovered,
      describe,
    });
  }

  const loop = createFrameLoop(() => {
    paint();
    return false;
  });

  /** Brings a row into view with the least movement, at once (keyboard use must not lag). */
  function scrollIntoWindow(index: number): void {
    const top = index * ROW_HEIGHT;
    const bottom = top + ROW_HEIGHT;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = bottom - scroller.clientHeight;
    }
  }

  function moveActive(element: Element, focus: boolean): void {
    active = element;
    const index = tree.indexOf(element);
    if (index >= 0) scrollIntoWindow(index);
    paint();
    view.markActive(element);
    if (focus) view.focusRow(element);
  }

  /** Makes the page element's row appear and, if it is out of view, glides the tree to it. */
  function showSelected(element: Element, smooth: boolean): void {
    const index = tree.reveal(element);
    if (index < 0) return;
    active = (tree.rows()[index] as TreeRow).element;
    paint();
    const top = scrollTargetFor({
      index,
      scrollTop: scroller.scrollTop,
      viewportHeight: scroller.clientHeight,
      count: tree.rows().length,
      rowHeight: ROW_HEIGHT,
    });
    if (top === null) return;
    if (typeof scroller.scrollTo === 'function') {
      scroller.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
    } else {
      scroller.scrollTop = top;
    }
  }

  function select(element: Element): void {
    store.set({ selected: element });
  }

  function pick(element: Element): void {
    select(element);
    ctx.events.emit('pick', { element });
  }

  // --- events on the tree ---------------------------------------------------------------------
  let restoreHover: Element | null = null;
  let pointerInside = false;

  function rowEvent(event: Event): Element | null {
    return view.elementAt(event.target);
  }

  function onPointerOver(event: Event): void {
    const element = rowEvent(event);
    if (!element) return;
    if (!pointerInside) {
      pointerInside = true;
      restoreHover = store.get().hovered;
    }
    store.set({ hovered: element });
  }

  function onPointerLeave(): void {
    if (!pointerInside) return;
    pointerInside = false;
    store.set({ hovered: restoreHover?.isConnected ? restoreHover : null });
    restoreHover = null;
  }

  function onFocusIn(event: Event): void {
    const element = rowEvent(event);
    if (!element) return;
    active = element;
    view.markActive(element);
    store.set({ hovered: element });
  }

  function onClick(event: Event): void {
    const element = rowEvent(event);
    if (!element) return;
    active = element;
    if (view.isTwisty(event.target)) {
      tree.toggle(element);
      paint();
      return;
    }
    view.markActive(element);
    select(element);
  }

  function onDoubleClick(event: Event): void {
    const element = rowEvent(event);
    if (element && !view.isTwisty(event.target)) pick(element);
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || !active) return;
    if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space') {
      event.preventDefault();
      if (event.code === 'Space') select(active);
      else pick(active);
      return;
    }
    const action = treeKeyAction(event.code, tree.rows(), tree.indexOf(active));
    if (!action) return;
    event.preventDefault();
    const target = (tree.rows()[action.index] as TreeRow).element;
    if (action.kind === 'expand') tree.expand(target);
    else if (action.kind === 'collapse') tree.collapse(target);
    moveActive(target, true);
  }

  view.tree.addEventListener('pointerover', onPointerOver);
  view.tree.addEventListener('pointerleave', onPointerLeave);
  view.tree.addEventListener('focusin', onFocusIn);
  view.tree.addEventListener('click', onClick);
  view.tree.addEventListener('dblclick', onDoubleClick);
  view.tree.addEventListener('keydown', onKeyDown);
  view.closeButton.addEventListener('click', () => store.set({ panel: 'none' }));

  const stopEscape = ctx.onEscape(() => {
    if (!isOpen || !view.hasFocus()) return false;
    store.set({ panel: 'none' });
    return true;
  }, 10);

  // --- open / close ---------------------------------------------------------------------------
  /** Starts watching the page; the returned function stops it. */
  function watch(): () => void {
    let timer: ReturnType<typeof setTimeout> | undefined;

    function refresh(): void {
      timer = undefined;
      const before = scroller.scrollTop;
      const first = Math.floor(before / ROW_HEIGHT);
      const anchor = tree.rows()[first]?.element ?? null;
      tree.refresh();
      contents.clear();
      const anchorAt = anchor ? tree.indexOf(anchor) : -1;
      if (anchorAt >= 0 && anchorAt !== first) {
        scroller.scrollTop = anchorAt * ROW_HEIGHT + (before - first * ROW_HEIGHT);
      }
      if (active && tree.indexOf(active) < 0) active = null;
      paint();
    }

    const mutations = new MutationObserver((records) => {
      if (timer === undefined && records.some((record) => !ctx.isOverlayNode(record.target))) {
        timer = setTimeout(refresh, TREE_REFRESH_MS);
      }
    });
    mutations.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['id', 'class'],
    });
    const onScroll = () => loop.request();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(onScroll) : null;
    sizes?.observe(scroller);

    return () => {
      clearTimeout(timer);
      mutations.disconnect();
      sizes?.disconnect();
      scroller.removeEventListener('scroll', onScroll);
    };
  }

  function open(): void {
    isOpen = true;
    clearTimeout(clearTimer);
    view.setOpen(true);
    ctx.setInset('left', PANEL_WIDTH);
    tree.refresh();
    contents.clear();
    active = null;
    stopOpen = watch();
    const { selected } = store.get();
    if (selected) showSelected(selected, false);
    else paint();
  }

  function close(): void {
    isOpen = false;
    stopOpen?.();
    stopOpen = null;
    view.setOpen(false);
    ctx.setInset('left', 0);
    pointerInside = false;
    // Let the panel finish sliding out with its rows in place.
    clearTimer = setTimeout(() => {
      view.clear();
      contents.clear();
    }, PANEL_SLIDE_MS);
  }

  const stopStore = store.subscribe((state, prev) => {
    if (state.panel !== prev.panel) {
      if (state.panel === 'layers') open();
      else if (isOpen) close();
      return;
    }
    if (!isOpen) return;
    if (state.selected !== prev.selected) {
      if (state.selected) showSelected(state.selected, true);
      else paint();
    }
    if (state.hovered !== prev.hovered) view.markHover(state.hovered);
  });
  if (store.get().panel === 'layers') open();

  return {
    destroy() {
      stopStore();
      stopEscape();
      loop.stop();
      clearTimeout(clearTimer);
      stopOpen?.();
      stopOpen = null;
      if (isOpen) ctx.setInset('left', 0);
      isOpen = false;
      view.element.remove();
    },
  };
}
