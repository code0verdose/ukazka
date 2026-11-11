import { componentChain, displayComponent } from '../anchor';

/**
 * Name of the component rooted at the element, that is, its parent shows a different component.
 * Names are the same ones the inspector shows.
 */
export function componentLabel(
  element: Element,
  chainOf: (el: Element) => string[] = componentChain,
): string | null {
  const name = displayComponent(chainOf(element));
  if (!name) return null;
  const parent = element.parentElement;
  return parent && displayComponent(chainOf(parent)) === name ? null : name;
}
