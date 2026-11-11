// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createKeyedList } from './keyed-list.util';

function item(key: number, signature = 'a') {
  return {
    key,
    signature,
    build: () => {
      const li = document.createElement('li');
      li.textContent = `${key}${signature}`;
      return li;
    },
  };
}

describe('createKeyedList', () => {
  it('renders items in order and reuses nodes whose signature did not change', () => {
    const ul = document.createElement('ul');
    const list = createKeyedList<number>(ul);
    list.update([item(1), item(2)]);
    const [first, second] = Array.from(ul.children);

    list.update([item(1), item(2, 'b'), item(3)]);
    expect(ul.children[0]).toBe(first);
    expect(ul.children[1]).not.toBe(second);
    expect(Array.from(ul.children).map((li) => li.textContent)).toEqual(['1a', '2b', '3a']);
  });

  it('removes items that are gone and follows a new order', () => {
    const ul = document.createElement('ul');
    const list = createKeyedList<number>(ul);
    list.update([item(1), item(2), item(3)]);
    const nodes = Array.from(ul.children);
    list.update([item(3), item(1)]);
    expect(Array.from(ul.children)).toEqual([nodes[2], nodes[0]]);
  });

  it('does not touch the container when nothing changed', () => {
    const ul = document.createElement('ul');
    const list = createKeyedList<number>(ul);
    list.update([item(1)]);
    let touched = 0;
    new MutationObserver(() => touched++).observe(ul, { childList: true });
    list.update([item(1)]);
    expect(touched).toBe(0);
  });
});
