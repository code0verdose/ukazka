// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { componentRootName } from './component-name.util';

describe('componentRootName', () => {
  const parent = document.createElement('div');
  const child = document.createElement('span');
  parent.append(child);
  const chains = new Map<Element, string[]>();
  const chainOf = (el: Element) => chains.get(el) ?? [];

  it('names the component when the parent shows a different one', () => {
    chains.set(parent, ['Card', 'App']);
    chains.set(child, ['Badge', 'Card', 'App']);
    expect(componentRootName(child, chainOf)).toBe('Badge');
  });

  it('is empty when the parent belongs to the same component', () => {
    chains.set(child, ['Card', 'App']);
    expect(componentRootName(child, chainOf)).toBeNull();
  });

  it('labels only the outermost node of a library component', () => {
    chains.set(parent, ['Hero', 'App']);
    chains.set(child, ['@mantine/core/Box', '@mantine/core/Button', 'Hero', 'App']);
    expect(componentRootName(child, chainOf)).toBe('Button');
    const inner = document.createElement('i');
    child.append(inner);
    chains.set(inner, ['@mantine/core/Box', '@mantine/core/Text', '@mantine/core/Button', 'Hero']);
    expect(componentRootName(inner, chainOf)).toBeNull();
  });

  it('names a top level element without a parent chain', () => {
    expect(componentRootName(parent, () => ['Card'])).toBe('Card');
  });

  it('is empty for pages without components', () => {
    expect(componentRootName(child, () => [])).toBeNull();
  });
});
