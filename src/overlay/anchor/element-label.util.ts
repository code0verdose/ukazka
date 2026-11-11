import { isStableClass, isStableId } from './stable-name.util';

/** Short human label of an element: tag with its id or first stable class, e.g. "div.card". */
export function elementLabel(element: Element): string {
  const tag = element.localName;
  if (isStableId(element.id)) return `${tag}#${element.id}`;
  const first = classNames(element).find(isStableClass);
  return first ? `${tag}.${first}` : tag;
}

/** Class tokens of an HTML or SVG element. */
export function classNames(element: Element): string[] {
  return (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
}
