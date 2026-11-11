import { LIMITS } from '../../shared';

const ATTR_NAMES = ['src', 'alt', 'href', 'name', 'type', 'placeholder'] as const;
const LABEL_ATTRS = ['aria-label', 'alt', 'title'] as const;
const ATTR_VALUE_CHARS = 200;
const NO_TEXT_TAGS = new Set(['script', 'style', 'noscript', 'template']);

/** Cuts `value` to `max` characters, ending with an ellipsis when something was removed. */
export function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

/** Trimmed text content with collapsed whitespace, capped by LIMITS.anchorTextChars. */
export function elementText(element: Element): string {
  if (NO_TEXT_TAGS.has(element.localName)) return '';
  const collapsed = (element.textContent ?? '').replace(/\s+/g, ' ').trim();
  return truncate(collapsed, LIMITS.anchorTextChars);
}

/** Accessible label: aria-label, alt or title, whichever is set first. */
export function accessibleLabel(element: Element): string | undefined {
  for (const name of LABEL_ATTRS) {
    const value = element.getAttribute(name)?.trim();
    if (value) return truncate(value, ATTR_VALUE_CHARS);
  }
  return undefined;
}

/** Meaningful non-empty attributes, long values trimmed. */
export function meaningfulAttrs(element: Element): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const name of ATTR_NAMES) {
    const value = element.getAttribute(name)?.trim();
    if (value) attrs[name] = truncate(value, ATTR_VALUE_CHARS);
  }
  return attrs;
}
