import { h } from '../shell/dom.util';
import { CLOSE_ICON, createIcon } from '../shell/icons.util';
import type { RowContent } from './layer-row.util';
import { createRowView, type RowView } from './layer-row.view';
import type { TreeRow } from './layer-tree.service';
import { ROW_HEIGHT, TREE_OWN_KEYS } from './layers.constant';
import { LAYERS_STRINGS } from './layers.strings.constant';

export interface PaintInput {
  rows: readonly TreeRow[];
  /** Window of rows to render, `end` exclusive. */
  start: number;
  end: number;
  active: Element | null;
  /** Row index of `active`, -1 when it has none. */
  activeIndex: number;
  selected: Element | null;
  hovered: Element | null;
  describe(row: TreeRow): RowContent;
}

export interface PanelView {
  readonly element: HTMLElement;
  /** The scrolling box; the tree inside it is as tall as the whole list. */
  readonly scroller: HTMLElement;
  readonly tree: HTMLElement;
  readonly closeButton: HTMLButtonElement;
  setOpen(open: boolean): void;
  setEmpty(empty: boolean): void;
  /** Reconciles the rendered rows with the window; rows leaving it are removed. */
  paint(input: PaintInput): void;
  /** The page element of the row that contains the event target. */
  elementAt(target: EventTarget | null): Element | null;
  isTwisty(target: EventTarget | null): boolean;
  markHover(element: Element | null): void;
  markActive(element: Element | null): void;
  focusRow(element: Element): void;
  hasFocus(): boolean;
  clear(): void;
}

/** The panel: a heading with a close button, then a scroller holding the virtualized tree. */
export function createPanelView(layer: HTMLElement): PanelView {
  const title = h('h2', { class: 'lp-title' }, [LAYERS_STRINGS.title]);
  const closeButton = h('button', {
    class: 'uk-iconbtn lp-close',
    type: 'button',
    'aria-label': LAYERS_STRINGS.close,
  });
  closeButton.append(createIcon('close', CLOSE_ICON));
  const head = h('header', { class: 'lp-head' }, [title, closeButton]);
  const tree = h('div', {
    class: 'lp-tree',
    role: 'tree',
    'aria-label': LAYERS_STRINGS.treeLabel,
    // Codes the tree handles itself; the global key bindings should leave them alone here.
    'data-own-keys': TREE_OWN_KEYS,
  });
  const scroller = h('div', { class: 'lp-scroll' }, [tree]);
  const empty = h('p', { class: 'lp-empty', hidden: '' }, [LAYERS_STRINGS.empty]);
  const element = h('aside', { class: 'lp', 'aria-label': LAYERS_STRINGS.title }, [
    head,
    scroller,
    empty,
  ]);
  layer.append(element);

  const views = new Map<Element, RowView>();
  const owners = new WeakMap<Element, Element>();
  let hovered: Element | null = null;
  let treeHeight = -1;

  function focusOwner(): Document | ShadowRoot {
    return layer.getRootNode() as Document | ShadowRoot;
  }

  return {
    element,
    scroller,
    tree,
    closeButton,
    setOpen(open) {
      element.toggleAttribute('data-open', open);
    },
    setEmpty(isEmpty) {
      empty.hidden = !isEmpty;
    },
    paint({ rows, start, end, active, activeIndex, selected, hovered: hover, describe }) {
      const height = rows.length * ROW_HEIGHT;
      if (height !== treeHeight) {
        treeHeight = height;
        tree.style.height = `${height}px`;
      }
      hovered = hover;

      // The row holding focus stays rendered however far it is from the window.
      const wanted: number[] = [];
      for (let i = start; i < end; i++) wanted.push(i);
      if (activeIndex >= 0 && (activeIndex < start || activeIndex >= end)) {
        wanted.push(activeIndex);
        wanted.sort((a, b) => a - b);
      }

      const keep = new Set<Element>();
      for (const index of wanted) keep.add((rows[index] as TreeRow).element);
      const hadFocus = active !== null && focusOwner().activeElement === views.get(active)?.el;
      for (const [page, view] of views) {
        if (keep.has(page)) continue;
        view.el.remove();
        views.delete(page);
      }

      let reference: Element | null = tree.firstElementChild;
      for (const index of wanted) {
        const row = rows[index] as TreeRow;
        let view = views.get(row.element);
        if (!view) {
          view = createRowView();
          views.set(row.element, view);
          owners.set(view.el, row.element);
        }
        view.apply({ index, row, content: describe(row), selected: row.element === selected });
        view.setActive(row.element === active);
        view.setHover(row.element === hovered);
        if (view.el === reference) reference = reference.nextElementSibling;
        else tree.insertBefore(view.el, reference);
      }
      // Reordering a node drops its focus; give it back.
      const row = active ? views.get(active) : undefined;
      if (hadFocus && row && focusOwner().activeElement !== row.el) {
        row.el.focus({ preventScroll: true });
      }
    },
    elementAt(target) {
      const row = target instanceof Element ? target.closest('[role="treeitem"]') : null;
      return row ? (owners.get(row) ?? null) : null;
    },
    isTwisty(target) {
      return target instanceof Element && target.closest('.lp-twisty') !== null;
    },
    markHover(next) {
      if (hovered) views.get(hovered)?.setHover(false);
      hovered = next;
      if (next) views.get(next)?.setHover(true);
    },
    markActive(next) {
      for (const [page, view] of views) view.setActive(page === next);
    },
    focusRow(page) {
      views.get(page)?.el.focus({ preventScroll: true });
    },
    hasFocus() {
      const focused = focusOwner().activeElement;
      return focused !== null && element.contains(focused);
    },
    clear() {
      for (const view of views.values()) view.el.remove();
      views.clear();
      hovered = null;
      treeHeight = -1;
    },
  };
}
