// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { componentLabel } from './component-label.util';

describe('componentLabel', () => {
  const el = document.createElement('div');
  const parent = document.createElement('section');
  parent.append(el);

  it('names the element that roots a component', () => {
    const chain = (node: Element) => (node === el ? ['@mantine/core/Button'] : ['Page']);
    expect(componentLabel(el, chain)).toBe('Button');
  });

  it('shows the outermost library component, as the inspector does', () => {
    const chain = (node: Element) =>
      node === el ? ['@mantine/core/Box', '@mantine/core/Button', 'Hero'] : ['Hero'];
    expect(componentLabel(el, chain)).toBe('Button');
  });

  it('gives no label to inner nodes of one library component', () => {
    const inner = document.createElement('i');
    el.append(inner);
    const chain = (node: Element) =>
      node === inner
        ? ['@mantine/core/Text', '@mantine/core/Button', 'Hero']
        : ['@mantine/core/Box', '@mantine/core/Button', 'Hero'];
    expect(componentLabel(inner, chain)).toBeNull();
  });

  it('gives nothing to an element inside the same component as its parent', () => {
    expect(componentLabel(el, () => ['Card'])).toBeNull();
  });

  it('gives nothing outside React', () => {
    expect(componentLabel(el, () => [])).toBeNull();
  });
});
