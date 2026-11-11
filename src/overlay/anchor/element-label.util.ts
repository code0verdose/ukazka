import { isStableClass, isStableId } from './stable-name.util';

/** Mantine class naming a component part, e.g. "mantine-Button-root". */
const MANTINE_COMPONENT_CLASS = /^mantine-[A-Z]/;

/** Mantine utility classes that say nothing about what the element is. */
const MANTINE_STATE_CLASSES: ReadonlySet<string> = new Set([
  'mantine-focus-auto',
  'mantine-focus-always',
  'mantine-focus-never',
  'mantine-active',
]);

/** The most telling stable class: a Mantine component class, then the first non-state one. */
function pickClass(element: Element): string | undefined {
  const stable = classNames(element).filter(isStableClass);
  return (
    stable.find((name) => MANTINE_COMPONENT_CLASS.test(name)) ??
    stable.find((name) => !MANTINE_STATE_CLASSES.has(name)) ??
    stable[0]
  );
}

/** Short human label of an element: tag with its id or best stable class, e.g. "div.card". */
export function elementLabel(element: Element): string {
  const tag = element.localName;
  if (isStableId(element.id)) return `${tag}#${element.id}`;
  const picked = pickClass(element);
  return picked ? `${tag}.${picked}` : tag;
}

/** Class tokens of an HTML or SVG element. */
export function classNames(element: Element): string[] {
  return (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
}
