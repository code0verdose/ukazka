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

const ZERO_SIDES = /^0(px)?(\s+0(px)?){0,3}$/;
const TRANSPARENT = /^(transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\))$/;

/** True for a default value that tells the agent nothing about the element. */
function isDefault(prop: string, value: string): boolean {
  switch (prop) {
    case 'position':
      return value === 'static';
    case 'gap':
      return /^normal(\s+normal)?$/.test(value);
    case 'margin':
    case 'padding':
    case 'border-radius':
      return ZERO_SIDES.test(value);
    case 'background-color':
      return TRANSPARENT.test(value);
    case 'font-weight':
      return value === '400';
    default:
      return false;
  }
}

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
    if (value && !isDefault(prop, value)) styles[prop] = value;
  }
  return styles;
}
