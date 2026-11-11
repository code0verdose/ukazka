import { elementLabel } from '../anchor';
import { SERVICE_TAGS } from '../shell/shell.constant';
import { componentLabel } from './component-label.util';
import { LABEL_MIN_HEIGHT, LABEL_MIN_WIDTH, XRAY_MAX_ITEMS } from './layers.constant';
import type { ScrollMode, XrayItem, XrayScene } from './xray.types';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface Frame {
  element: Element;
  /** Index of the nearest drawn ancestor. */
  parent: number;
  /** Drawn ancestor whose overflow clips what is inside, -1 for none. */
  clipOwner: number;
  mode: ScrollMode;
}

function isClipping(style: CSSStyleDeclaration, element: Element): boolean {
  if (element === document.body || element === document.documentElement) return false;
  return [style.overflowX, style.overflowY, style.overflow].some(
    (value) => value !== '' && value !== 'visible',
  );
}

function modeFor(position: string, inherited: ScrollMode): ScrollMode {
  if (inherited === 'fixed' || position === 'fixed') return 'fixed';
  return position === 'sticky' ? 'live' : inherited;
}

/**
 * Measures the visible elements of the page, parents before children. Elements that are not
 * rendered, have no size or are service tags are left out; so is everything inside `display:none`
 * and `opacity:0`. An svg counts as one element. Reads layout, so call it outside the frame loop.
 */
export function collectXrayScene(
  isOverlayNode: (node: Node) => boolean,
  limit: number = XRAY_MAX_ITEMS,
): XrayScene {
  const items: XrayItem[] = [];
  const indexOf = new Map<Element, number>();
  const live: number[] = [];
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const stack: Frame[] = [];
  if (document.body)
    stack.push({ element: document.body, parent: -1, clipOwner: -1, mode: 'page' });

  while (stack.length > 0 && items.length < limit) {
    const frame = stack.pop() as Frame;
    const { element } = frame;
    if (SERVICE_TAGS.has(element.localName) || isOverlayNode(element)) continue;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.opacity === '0') continue;

    const mode = modeFor(style.position, frame.mode);
    const escapes = style.position === 'absolute' || style.position === 'fixed';
    const outerClip = escapes ? -1 : frame.clipOwner;
    let parent = frame.parent;
    let clipOwner = outerClip;

    const rect = element.getBoundingClientRect();
    const drawn =
      rect.width > 0 &&
      rect.height > 0 &&
      style.visibility !== 'hidden' &&
      style.visibility !== 'collapse';
    if (drawn) {
      const index = items.length;
      const large = rect.width >= LABEL_MIN_WIDTH && rect.height >= LABEL_MIN_HEIGHT;
      items.push({
        element,
        depth: parent < 0 ? 0 : (items[parent] as XrayItem).depth + 1,
        parent,
        clipParent: outerClip,
        label: large ? (componentLabel(element) ?? elementLabel(element)) : null,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        mode,
        baseX: rect.x,
        baseY: rect.y,
        scrollX,
        scrollY,
      });
      indexOf.set(element, index);
      if (mode === 'live') live.push(index);
      parent = index;
      if (isClipping(style, element)) clipOwner = index;
    } else if (escapes) {
      clipOwner = -1;
    }

    if (element.namespaceURI === SVG_NS) continue;
    const children = element.children;
    for (let i = children.length - 1; i >= 0; i--) {
      stack.push({ element: children[i] as Element, parent, clipOwner, mode });
    }
  }
  return { items, indexOf, live };
}

/** Reads the element's rectangle again and remembers the scroll position it was read at. */
export function remeasureItem(item: XrayItem, scrollX: number, scrollY: number): void {
  const rect = item.element.getBoundingClientRect();
  item.baseX = rect.x;
  item.baseY = rect.y;
  item.x = rect.x;
  item.y = rect.y;
  item.width = rect.width;
  item.height = rect.height;
  item.scrollX = scrollX;
  item.scrollY = scrollY;
}

/**
 * Moves the page items by how far the document scrolled since they were measured, so a scroll
 * costs arithmetic instead of a layout read per element. Fixed items stay; sticky ones are
 * measured by the caller.
 */
export function placeItems(items: readonly XrayItem[], scrollX: number, scrollY: number): void {
  for (const item of items) {
    if (item.mode === 'page') {
      item.x = item.baseX - (scrollX - item.scrollX);
      item.y = item.baseY - (scrollY - item.scrollY);
    } else if (item.mode === 'fixed') {
      item.x = item.baseX;
      item.y = item.baseY;
    }
  }
}
