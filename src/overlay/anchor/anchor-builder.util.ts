import type { Anchor } from '../../shared';
import { componentChain } from './component-chain.util';
import { readStyles } from './computed-styles.util';
import { accessibleLabel, elementText, meaningfulAttrs } from './element-info.util';
import { classNames, elementLabel } from './element-label.util';
import { buildSelector } from './selector.util';
import { findNearestSource, readSource, sourceIndexOf } from './source-reader.util';

/** Labels of the element and its ancestors, from the top down. */
function labelPath(element: Element): string[] {
  const labels: string[] = [];
  for (let node: Element | null = element; node; node = node.parentElement) {
    labels.unshift(elementLabel(node));
  }
  return labels;
}

/** Everything needed to describe the element to the agent and to find it on the page again. */
export function buildAnchor(element: Element): Anchor {
  const view = element.ownerDocument.defaultView ?? window;
  const box = element.getBoundingClientRect();
  const anchor: Anchor = {
    selector: buildSelector(element),
    path: labelPath(element),
    tag: element.localName,
    rect: {
      x: box.x + view.scrollX,
      y: box.y + view.scrollY,
      width: box.width,
      height: box.height,
    },
  };

  const classes = classNames(element);
  const role = element.getAttribute('role')?.trim();
  const text = elementText(element);
  const attrs = meaningfulAttrs(element);
  const label = accessibleLabel(element);
  const source = readSource(element);
  const components = componentChain(element);
  const styles = readStyles(element);

  if (element.id) anchor.id = element.id;
  if (classes.length > 0) anchor.classes = classes;
  if (role) anchor.role = role;
  if (label) anchor.label = label;
  if (text) anchor.text = text;
  if (Object.keys(attrs).length > 0) anchor.attrs = attrs;
  if (source) {
    anchor.source = source;
    const index = sourceIndexOf(element);
    if (index !== undefined) anchor.sourceIndex = index;
  } else {
    const nearest = findNearestSource(element);
    if (nearest) anchor.sourceNearest = nearest;
  }
  if (components.length > 0) anchor.components = components;
  if (Object.keys(styles).length > 0) anchor.styles = styles;
  return anchor;
}
