import { cssEscape } from './css-escape.util';
import { classNames } from './element-label.util';
import { isOverlayElement } from './overlay-element.util';
import { isStableClass, isStableId } from './stable-name.util';

const MAX_CLASSES = 3;

/**
 * Short CSS selector that matches only `element`. Prefers a stable id, then tag and stable classes,
 * adds `:nth-of-type` for indistinguishable siblings and climbs ancestors until the result is unique.
 * Falls back to a full `:nth-child` path. The overlay's own elements are never counted.
 */
export function buildSelector(element: Element): string {
  const root = element.getRootNode() as ParentNode;
  const segments: string[] = [];
  for (let current: Element | null = element; current; current = current.parentElement) {
    const segment = describeSegment(current, root);
    segments.unshift(segment);
    const selector = segments.join(' > ');
    if (isUnique(root, selector, element)) return selector;
    if (segment.startsWith('#')) break;
  }
  return fullPath(element);
}

function describeSegment(element: Element, root: ParentNode): string {
  if (isStableId(element.id)) {
    const byId = `#${cssEscape(element.id)}`;
    if (queryAll(root, byId).length === 1) return byId;
  }
  const classes = classNames(element).filter(isStableClass).slice(0, MAX_CLASSES);
  const compound = element.localName + classes.map((name) => `.${cssEscape(name)}`).join('');
  const parent = element.parentNode as ParentNode | null;
  if (!parent) return compound;
  const lookalikes = visibleChildren(parent).filter((sibling) => safeMatches(sibling, compound));
  if (lookalikes.length < 2) return compound;
  const sameTag = visibleChildren(parent).filter(
    (sibling) => sibling.localName === element.localName,
  );
  return `${compound}:nth-of-type(${sameTag.indexOf(element) + 1})`;
}

function fullPath(element: Element): string {
  const parts: string[] = [];
  for (let current: Element | null = element; current; current = current.parentElement) {
    const parent = current.parentNode as ParentNode | null;
    const indexed = parent !== null && parent.nodeType !== Node.DOCUMENT_NODE;
    const index = indexed ? visibleChildren(parent).indexOf(current) + 1 : 0;
    parts.unshift(indexed ? `${current.localName}:nth-child(${index})` : current.localName);
  }
  return parts.join(' > ');
}

function visibleChildren(parent: ParentNode): Element[] {
  return Array.from(parent.children).filter((child) => !isOverlayElement(child));
}

function safeMatches(element: Element, selector: string): boolean {
  try {
    return element.matches(selector);
  } catch {
    return false;
  }
}

function queryAll(root: ParentNode, selector: string): Element[] {
  try {
    return Array.from(root.querySelectorAll(selector)).filter((found) => !isOverlayElement(found));
  } catch {
    return [];
  }
}

function isUnique(root: ParentNode, selector: string, element: Element): boolean {
  const found = queryAll(root, selector);
  return found.length === 1 && found[0] === element;
}
