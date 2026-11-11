// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { goDown, goSibling, goUp } from './navigation.util';

function build() {
  document.body.innerHTML = `
    <main id="main">
      <section id="a"><p id="a1"></p><script id="s"></script><p id="a2"></p></section>
      <section id="b"></section>
    </main>`;
  const get = (id: string) => {
    const el = document.getElementById(id);
    if (!el) throw new Error(id);
    return el;
  };
  return { main: get('main'), a: get('a'), b: get('b'), a1: get('a1'), a2: get('a2'), s: get('s') };
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('goUp', () => {
  it('moves to the parent and remembers where it came from', () => {
    const { a, a1, main } = build();
    const first = goUp(a1, []);
    expect(first).toEqual({ element: a, path: [a1] });
    const second = goUp(a, first?.path ?? []);
    expect(second).toEqual({ element: main, path: [a1, a] });
  });

  it('stops at body', () => {
    build();
    expect(goUp(document.body, [])).toBeNull();
    expect(goUp(document.documentElement, [])).toBeNull();
  });
});

describe('goDown', () => {
  it('walks back along the remembered path', () => {
    const { a, a2, main } = build();
    const down1 = goDown(main, [a2, a]);
    expect(down1).toEqual({ element: a, path: [a2] });
    const down2 = goDown(a, down1?.path ?? []);
    expect(down2).toEqual({ element: a2, path: [] });
  });

  it('ignores a remembered element that is not a child any more', () => {
    const { a, a1, b } = build();
    expect(goDown(b, [a1])?.element).toBeUndefined();
    expect(goDown(a, [b])).toEqual({ element: a1, path: [] });
  });

  it('goes to the first selectable child when nothing is remembered', () => {
    const { a, a1 } = build();
    expect(goDown(a, [])).toEqual({ element: a1, path: [] });
  });

  it('skips service tags and returns null for a leaf', () => {
    const { a1, s } = build();
    expect(goDown(a1, [])).toBeNull();
    expect(goDown(s.parentElement as Element, [])?.element).not.toBe(s);
  });
});

describe('goSibling', () => {
  it('moves to the next and previous element sibling, skipping service tags', () => {
    const { a1, a2, s } = build();
    expect(goSibling(a1, 1)).toBe(a2);
    expect(goSibling(a2, -1)).toBe(a1);
    expect(goSibling(a1, 1)).not.toBe(s);
  });

  it('returns null at the ends', () => {
    const { a1, a2 } = build();
    expect(goSibling(a1, -1)).toBeNull();
    expect(goSibling(a2, 1)).toBeNull();
  });

  it('returns null for the root element', () => {
    build();
    expect(goSibling(document.documentElement, 1)).toBeNull();
  });
});
