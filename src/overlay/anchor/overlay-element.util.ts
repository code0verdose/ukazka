import { HOST_TAG } from '../../shared';

/** True for the overlay host and anything rendered inside its shadow root. */
export function isOverlayElement(element: Element): boolean {
  if (element.localName === HOST_TAG || element.closest(HOST_TAG)) return true;
  const root = element.getRootNode();
  const host = (root as ShadowRoot).host as Element | undefined;
  return host !== undefined && isOverlayElement(host);
}
