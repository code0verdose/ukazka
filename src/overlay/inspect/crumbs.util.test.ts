// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { ancestorsOf, collapseChain, nextChain } from './crumbs.util';

beforeEach(() => {
  document.body.innerHTML = '<div id="a"><div id="b"><div id="c"></div></div></div><p id="p"></p>';
});

function el(id: string): Element {
  const found = document.getElementById(id);
  if (!found) throw new Error(id);
  return found;
}

describe('ancestorsOf', () => {
  it('lists elements from body down to the target', () => {
    expect(ancestorsOf(el('c'))).toEqual([document.body, el('a'), el('b'), el('c')]);
  });

  it('gives just body for body', () => {
    expect(ancestorsOf(document.body)).toEqual([document.body]);
  });
});

describe('nextChain', () => {
  it('builds a fresh chain for an unrelated target', () => {
    const result = nextChain([], el('b'));
    expect(result.chain).toEqual([document.body, el('a'), el('b')]);
    expect(result.index).toBe(2);
  });

  it('keeps the deeper tail when the new target is an ancestor already in the chain', () => {
    const first = nextChain([], el('c'));
    const up = nextChain(first.chain, el('a'));
    expect(up.chain).toBe(first.chain);
    expect(up.index).toBe(1);
  });

  it('replaces the chain when the target leaves it', () => {
    const first = nextChain([], el('c'));
    const other = nextChain(first.chain, el('p'));
    expect(other.chain).toEqual([document.body, el('p')]);
  });

  it('rebuilds the chain when it no longer matches the DOM', () => {
    const first = nextChain([], el('c'));
    el('b').remove();
    const again = nextChain(first.chain, el('a'));
    expect(again.chain).toEqual([document.body, el('a')]);
  });
});

describe('collapseChain', () => {
  it('shows everything when it fits', () => {
    expect(collapseChain(5, 4, 8)).toEqual([0, 1, 2, 3, 4]);
  });

  it('keeps the first item, folds the middle and keeps the end around the current item', () => {
    expect(collapseChain(20, 19, 8)).toEqual([0, 'gap', 14, 15, 16, 17, 18, 19]);
  });

  it('keeps the current item visible with a little of what lies deeper', () => {
    const result = collapseChain(20, 10, 8);
    expect(result[0]).toBe(0);
    expect(result).toContain(10);
    expect(result).toContain(11);
    expect(result.at(-1)).toBe('gap');
    expect(result.filter((x) => x !== 'gap').length).toBeLessThanOrEqual(8);
  });

  it('does not fold when the window starts right after the first item', () => {
    expect(collapseChain(9, 8, 8)).toEqual([0, 'gap', 3, 4, 5, 6, 7, 8]);
    expect(collapseChain(8, 7, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
});
