import type { Anchor } from '../../shared';
import { elementText } from './element-info.util';
import { elementLabel } from './element-label.util';
import { isOverlayElement } from './overlay-element.util';
import { findSourceElements } from './source-reader.util';

function queryAll(root: ParentNode, selector: string): Element[] {
  try {
    return Array.from(root.querySelectorAll(selector)).filter((found) => !isOverlayElement(found));
  } catch {
    return [];
  }
}

function bySource(anchor: Anchor, root: ParentNode): Element | null {
  if (!anchor.source) return null;
  const same = findSourceElements(root, anchor.source);
  const found =
    anchor.sourceIndex === undefined
      ? same.length === 1
        ? same[0]
        : undefined
      : same[anchor.sourceIndex];
  return found && found.localName === anchor.tag ? found : null;
}

function bySelector(anchor: Anchor, root: ParentNode): Element | null {
  const found = queryAll(root, anchor.selector).filter((node) => node.localName === anchor.tag);
  return found.length === 1 ? (found[0] ?? null) : null;
}

/** True when the ancestors of `element` carry the labels of `path`, the element itself being last. */
function matchesPath(element: Element, path: readonly string[]): boolean {
  let node: Element | null = element;
  for (let i = path.length - 1; i >= 0; i--) {
    if (!node || elementLabel(node) !== path[i]) return false;
    node = node.parentElement;
  }
  return true;
}

function byPath(anchor: Anchor, root: ParentNode): Element | null {
  if (anchor.path.length === 0) return null;
  const matches = queryAll(root, anchor.tag).filter((node) => matchesPath(node, anchor.path));
  if (anchor.text === undefined) return matches.length === 1 ? (matches[0] ?? null) : null;
  return matches.find((node) => elementText(node) === anchor.text) ?? null;
}

/**
 * Finds the anchored element on the current page, or null when it is gone. Tries, in order: the source
 * location with its index, the selector, the ancestor path checked against the element's text.
 */
export function resolveAnchor(anchor: Anchor, root: ParentNode = document): Element | null {
  return bySource(anchor, root) ?? bySelector(anchor, root) ?? byPath(anchor, root);
}
