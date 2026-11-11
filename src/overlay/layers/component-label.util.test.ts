// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { componentLabel, shortComponentName } from './component-label.util';

describe('shortComponentName', () => {
  it('drops the package prefix', () => {
    expect(shortComponentName('@mantine/core/Button')).toBe('Button');
    expect(shortComponentName('Card')).toBe('Card');
  });
});

describe('componentLabel', () => {
  const el = document.createElement('div');
  const parent = document.createElement('section');
  parent.append(el);

  it('names the element that roots a component', () => {
    const chain = (node: Element) => (node === el ? ['@mantine/core/Button'] : ['Page']);
    expect(componentLabel(el, chain)).toBe('Button');
  });

  it('gives nothing to an element inside the same component as its parent', () => {
    expect(componentLabel(el, () => ['Card'])).toBeNull();
  });

  it('gives nothing outside React', () => {
    expect(componentLabel(el, () => [])).toBeNull();
  });
});
