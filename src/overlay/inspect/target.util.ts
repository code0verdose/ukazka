import { HOST_TAG } from '../../shared';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Tags that are never worth pointing at. */
const SKIPPED_TAGS: ReadonlySet<string> = new Set([
  'script',
  'style',
  'link',
  'meta',
  'head',
  'title',
  'base',
  'noscript',
  'template',
  'source',
  'track',
  'param',
  'area',
  HOST_TAG,
]);

export function isSelectable(element: Element): boolean {
  return !SKIPPED_TAGS.has(element.localName);
}

export type TargetResult =
  | { kind: 'element'; element: Element }
  | { kind: 'overlay' }
  | { kind: 'none' };

/** Anything drawn inside an svg is addressed as the outermost svg itself. */
function collapseSvg(element: Element): Element {
  let svg: Element | null = null;
  for (
    let current: Element | null = element;
    current && current.namespaceURI === SVG_NS;
    current = current.parentElement
  ) {
    if (current.localName === 'svg') svg = current;
  }
  return svg ?? element;
}

/**
 * Chooses the element for the pointer from the hit stack (topmost first). When the topmost hit is
 * the overlay itself the cursor is over its interface and the highlight should stay where it is.
 */
export function resolveTarget(
  stack: readonly Element[],
  isOverlayNode: (node: Node) => boolean,
): TargetResult {
  const first = stack[0];
  if (!first) return { kind: 'none' };
  if (isOverlayNode(first)) return { kind: 'overlay' };
  for (const element of stack) {
    if (isOverlayNode(element) || !isSelectable(element)) continue;
    return { kind: 'element', element: collapseSvg(element) };
  }
  return { kind: 'none' };
}
