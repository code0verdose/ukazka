import { componentChain } from '../anchor';

/**
 * Component name when the element is the root node of that component, that is, its parent belongs
 * to a different component (or to none).
 */
export function componentRootName(
  element: Element,
  chainOf: (el: Element) => string[] = componentChain,
): string | null {
  const name = chainOf(element)[0];
  if (!name) return null;
  const parent = element.parentElement;
  const parentName = parent ? chainOf(parent)[0] : undefined;
  return parentName === name ? null : name;
}
