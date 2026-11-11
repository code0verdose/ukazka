const BASE_PROPS = [
  'display',
  'position',
  'width',
  'height',
  'margin',
  'padding',
  'gap',
  'font-size',
  'font-weight',
  'line-height',
  'color',
  'background-color',
  'border-radius',
] as const;
const FLEX_PROPS = ['flex-direction', 'justify-content', 'align-items'] as const;
const GRID_PROPS = ['grid-auto-flow', 'justify-content', 'align-items'] as const;

/** Key computed styles of an element; layout properties are added for flex and grid containers. */
export function readStyles(element: Element): Record<string, string> {
  const computed = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!computed) return {};
  const display = computed.getPropertyValue('display');
  const props: readonly string[] = display.includes('grid')
    ? [...BASE_PROPS, ...GRID_PROPS]
    : display.includes('flex')
      ? [...BASE_PROPS, ...FLEX_PROPS]
      : BASE_PROPS;
  const styles: Record<string, string> = {};
  for (const prop of props) {
    const value = computed.getPropertyValue(prop).trim();
    if (value) styles[prop] = value;
  }
  return styles;
}
