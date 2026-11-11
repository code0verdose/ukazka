import { isSelectable } from './target.util';

export interface Step {
  element: Element;
  /** Elements passed on the way up, nearest last; `goDown` consumes it. */
  path: Element[];
}

/** Parent of the element; the walk ends at body. */
export function goUp(current: Element, path: readonly Element[]): Step | null {
  const parent = current.parentElement;
  if (!parent || current === document.body || current === document.documentElement) return null;
  return { element: parent, path: [...path, current] };
}

/** Back down the path walked up, otherwise the first selectable child. */
export function goDown(current: Element, path: readonly Element[]): Step | null {
  const remembered = path.at(-1);
  if (remembered && remembered.parentElement === current && isSelectable(remembered)) {
    return { element: remembered, path: path.slice(0, -1) };
  }
  for (const child of current.children) {
    if (isSelectable(child)) return { element: child, path: [] };
  }
  return null;
}

/** Next (1) or previous (-1) selectable sibling, without wrapping. */
export function goSibling(current: Element, direction: 1 | -1): Element | null {
  let sibling = direction === 1 ? current.nextElementSibling : current.previousElementSibling;
  while (sibling && !isSelectable(sibling)) {
    sibling = direction === 1 ? sibling.nextElementSibling : sibling.previousElementSibling;
  }
  return sibling;
}
