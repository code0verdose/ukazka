import { h } from '../shell/dom.util';
import type { RowContent } from './layer-row.util';
import type { TreeRow } from './layer-tree.service';
import {
  INDENT,
  MAX_INDENT_LEVELS,
  ROW_HEIGHT,
  ROW_PADDING_X,
  TWISTY_CENTER,
} from './layers.constant';

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface RowState {
  index: number;
  row: TreeRow;
  content: RowContent;
  selected: boolean;
}

export interface RowView {
  readonly el: HTMLElement;
  /** Brings the row up to date; DOM is touched only for what differs from the last call. */
  apply(state: RowState): void;
  setHover(on: boolean): void;
  /** The one row of the tree in the tab order. */
  setActive(on: boolean): void;
}

function chevron(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M6 3.5 10.5 8 6 12.5');
  svg.append(path);
  return svg;
}

/** One row of the layer tree: guides, twisty, tag, `#id` or `.class`, component chip, leaf text. */
export function createRowView(): RowView {
  const guides = h('span', { class: 'lp-guides', 'aria-hidden': 'true' });
  const twisty = h('span', { class: 'lp-twisty', 'aria-hidden': 'true' }, [chevron()]);
  const tag = h('span', { class: 'lp-tag' });
  const name = h('span', { class: 'lp-name' });
  const component = h('span', { class: 'lp-comp' });
  const text = h('span', { class: 'lp-text' });
  const el = h('div', { class: 'lp-row', role: 'treeitem', tabindex: '-1' }, [
    guides,
    twisty,
    tag,
    name,
    component,
    text,
  ]);

  let level = -1;
  let shape = '';
  let content = '';
  let placed = -1;

  function setLevel(next: number): void {
    if (next === level) return;
    level = next;
    el.style.setProperty('--lp-level', String(next));
    guides.replaceChildren(
      ...Array.from({ length: next }, (_, i) => {
        const guide = h('i');
        guide.style.left = `${ROW_PADDING_X + i * INDENT + TWISTY_CENTER}px`;
        return guide;
      }),
    );
  }

  function setContent(next: RowContent): void {
    const key = [next.tag, next.name, next.component, next.text].join('\u0000');
    if (key === content) return;
    content = key;
    tag.textContent = next.tag;
    name.textContent = next.name ?? '';
    name.hidden = next.name === null;
    component.textContent = next.component ?? '';
    component.hidden = next.component === null;
    text.textContent = next.text ?? '';
    text.hidden = next.text === null;
  }

  return {
    el,
    apply({ index, row, content: next, selected }) {
      if (index !== placed) {
        placed = index;
        el.style.transform = `translateY(${index * ROW_HEIGHT}px)`;
      }
      setLevel(Math.min(row.depth, MAX_INDENT_LEVELS));
      const key = [row.depth, row.hasChildren, row.expanded, row.posInSet, row.setSize, selected];
      const joined = key.join('|');
      if (joined !== shape) {
        shape = joined;
        el.setAttribute('aria-level', String(row.depth + 1));
        el.setAttribute('aria-posinset', String(row.posInSet));
        el.setAttribute('aria-setsize', String(row.setSize));
        el.setAttribute('aria-selected', String(selected));
        if (row.hasChildren) el.setAttribute('aria-expanded', String(row.expanded));
        else el.removeAttribute('aria-expanded');
        el.toggleAttribute('data-parent', row.hasChildren);
        el.toggleAttribute('data-open', row.expanded);
        el.toggleAttribute('data-selected', selected);
      }
      setContent(next);
    },
    setHover(on) {
      el.toggleAttribute('data-hover', on);
    },
    setActive(on) {
      el.setAttribute('tabindex', on ? '0' : '-1');
    },
  };
}
