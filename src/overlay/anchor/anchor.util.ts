import type { Anchor, SourceLoc } from '../../shared';

// Placeholders until EPIC-002 (story 002-04). Signatures are the contract for the rest of the overlay.

/** Short human label of an element: tag with its id or first class, e.g. "div.card". */
export function elementLabel(element: Element): string {
  return element.tagName.toLowerCase();
}

/** React component chain of an element, nearest first. Empty when the page is not React. */
export function componentChain(_element: Element): string[] {
  return [];
}

/** Source location from the element's own source attribute, if it has one. */
export function readSource(_element: Element): SourceLoc | null {
  return null;
}

/** Everything needed to describe the element to the agent and to find it on the page again. */
export function buildAnchor(element: Element): Anchor {
  const rect = element.getBoundingClientRect();
  const tag = element.tagName.toLowerCase();
  return {
    selector: tag,
    path: [tag],
    tag,
    rect: {
      x: rect.x + window.scrollX,
      y: rect.y + window.scrollY,
      width: rect.width,
      height: rect.height,
    },
  };
}

/** Finds the anchored element on the current page, or null when it is gone. */
export function resolveAnchor(anchor: Anchor, root: ParentNode = document): Element | null {
  return root.querySelector(anchor.selector);
}
