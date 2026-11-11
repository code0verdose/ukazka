import { componentChain } from '../anchor';

/** Library components arrive as `@scope/pkg/Name`; only the name is worth showing. */
export function shortComponentName(name: string): string {
  return name.slice(name.lastIndexOf('/') + 1);
}

/** Name of the component rooted at the element, that is, its parent belongs to another component. */
export function componentLabel(
  element: Element,
  chainOf: (el: Element) => string[] = componentChain,
): string | null {
  const name = chainOf(element)[0];
  if (!name) return null;
  const parent = element.parentElement;
  if (parent && chainOf(parent)[0] === name) return null;
  return shortComponentName(name);
}
