import type { Box } from '../shell/overlay-context.types';

export interface Sides {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface BoxMetrics {
  margin: Sides;
  padding: Sides;
  border: Sides;
}

function px(value: string): number {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : 0;
}

function sides(read: (side: string) => string): Sides {
  return {
    top: px(read('Top')),
    right: px(read('Right')),
    bottom: px(read('Bottom')),
    left: px(read('Left')),
  };
}

/** Margin, padding and border widths of an element. Negative margins draw nothing, so they read as 0. */
export function readBoxMetrics(
  element: Element,
  getStyle: (el: Element) => CSSStyleDeclaration = (el) => getComputedStyle(el),
): BoxMetrics {
  const style = getStyle(element);
  const margin = sides((side) => style[`margin${side}` as 'marginTop']);
  return {
    margin: {
      top: Math.max(0, margin.top),
      right: Math.max(0, margin.right),
      bottom: Math.max(0, margin.bottom),
      left: Math.max(0, margin.left),
    },
    padding: sides((side) => style[`padding${side}` as 'paddingTop']),
    border: sides((side) => style[`border${side}Width` as 'borderTopWidth']),
  };
}

export function expandBox(box: Box, by: Sides): Box {
  return {
    x: box.x - by.left,
    y: box.y - by.top,
    width: box.width + by.left + by.right,
    height: box.height + by.top + by.bottom,
  };
}

export function insetBox(box: Box, by: Sides): Box {
  return {
    x: box.x + by.left,
    y: box.y + by.top,
    width: Math.max(0, box.width - by.left - by.right),
    height: Math.max(0, box.height - by.top - by.bottom),
  };
}

export function sameBox(a: Box | null, b: Box | null): boolean {
  if (!a || !b) return a === b;
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function toBox(rect: DOMRect): Box {
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}
