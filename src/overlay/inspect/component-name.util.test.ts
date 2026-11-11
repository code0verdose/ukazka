// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { componentRootName } from './component-name.util';

describe('componentRootName', () => {
  const parent = document.createElement('div');
  const child = document.createElement('span');
  parent.append(child);
  const chains = new Map<Element, string[]>([
    [parent, ['Card', 'App']],
    [child, ['Badge', 'Card', 'App']],
  ]);
  const chainOf = (el: Element) => chains.get(el) ?? [];

  it('names the component when the element is its root', () => {
    expect(componentRootName(child, chainOf)).toBe('Badge');
  });

  it('is empty when the parent belongs to the same component', () => {
    chains.set(child, ['Card', 'App']);
    expect(componentRootName(child, chainOf)).toBeNull();
  });

  it('names the component of a top level element without a parent chain', () => {
    expect(componentRootName(parent, () => ['Card'])).toBe('Card');
  });

  it('is empty for pages without components', () => {
    expect(componentRootName(child, () => [])).toBeNull();
  });
});
