import { componentChain, displayComponent } from '../anchor';

/**
 * Component name when the element is the outermost node of that component, that is, its parent
 * shows a different component (or none).
 */
export function componentRootName(
  element: Element,
  chainOf: (el: Element) => string[] = componentChain,
): string | null {
  const name = displayComponent(chainOf(element));
  if (!name) return null;
  const parent = element.parentElement;
  const parentName = parent ? displayComponent(chainOf(parent)) : null;
  return parentName === name ? null : name;
}
