// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Box } from '../shell/overlay-context.types';
import { collectXrayScene, placeItems, remeasureItem } from './xray-collect.util';

function setRect(element: Element, box: Box): void {
  element.getBoundingClientRect = () =>
    ({
      ...box,
      left: box.x,
      top: box.y,
      right: box.x + box.width,
      bottom: box.y + box.height,
      toJSON() {},
    }) as DOMRect;
}

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const box = (x = 0, y = 0, width = 100, height = 50): Box => ({ x, y, width, height });
const collect = (overlay: (node: Node) => boolean = () => false, limit?: number) =>
  collectXrayScene(overlay, limit);
const ids = (scene: ReturnType<typeof collect>) =>
  scene.items.map((item) => item.element.id || item.element.localName);

function layout(html: string, rects: Record<string, Box>): void {
  document.body.innerHTML = html;
  setRect(document.body, box(0, 0, 1000, 2000));
  for (const [id, rect] of Object.entries(rects)) setRect(byId(id), rect);
}

beforeEach(() => {
  document.body.innerHTML = '';
  window.scrollTo(0, 0);
});
afterEach(() => {
  document.body.innerHTML = '';
});

describe('what is collected', () => {
  it('collects visible elements in document order with depth and parent', () => {
    layout('<div id="a"><p id="b"></p></div><div id="c"></div>', {
      a: box(0, 0, 300, 100),
      b: box(10, 10, 100, 20),
      c: box(0, 200),
    });
    const scene = collect();
    expect(ids(scene)).toEqual(['body', 'a', 'b', 'c']);
    expect(scene.items.map((i) => [i.depth, i.parent])).toEqual([
      [0, -1],
      [1, 0],
      [2, 1],
      [1, 0],
    ]);
    expect(scene.indexOf.get(byId('b'))).toBe(2);
  });

  it('skips service tags and the overlay itself', () => {
    layout(
      '<script id="s"></script><style id="st"></style><div id="mine"></div><div id="a"></div>',
      {
        s: box(),
        st: box(),
        mine: box(),
        a: box(),
      },
    );
    const scene = collect((node) => node === byId('mine'));
    expect(ids(scene)).toEqual(['body', 'a']);
  });

  it('skips zero-size elements but still looks inside them', () => {
    layout('<div id="wrap"><p id="p"></p></div>', { wrap: box(0, 0, 0, 0), p: box(5, 5, 50, 20) });
    const scene = collect();
    expect(ids(scene)).toEqual(['body', 'p']);
    expect(scene.items[1]?.parent).toBe(0);
    expect(scene.items[1]?.depth).toBe(1);
  });

  it('skips display:none together with everything inside', () => {
    layout('<div id="gone" style="display:none"><p id="p"></p></div>', {
      gone: box(),
      p: box(),
    });
    expect(ids(collect())).toEqual(['body']);
  });

  it('skips opacity:0 subtrees', () => {
    layout('<div id="ghost" style="opacity:0"><p id="p"></p></div>', { ghost: box(), p: box() });
    expect(ids(collect())).toEqual(['body']);
  });

  it('does not draw visibility:hidden but draws a visible child', () => {
    layout(
      '<div id="h" style="visibility:hidden"><p id="p" style="visibility:visible"></p></div>',
      { h: box(), p: box(5, 5, 20, 20) },
    );
    expect(ids(collect())).toEqual(['body', 'p']);
  });

  it('treats an svg as one element', () => {
    layout('<svg id="icon"><path id="path"></path></svg>', { icon: box(0, 0, 24, 24) });
    expect(ids(collect())).toEqual(['body', 'icon']);
  });

  it('stops at the limit', () => {
    layout('<i id="a"></i><i id="b"></i><i id="c"></i>', { a: box(), b: box(), c: box() });
    expect(collect(() => false, 2).items).toHaveLength(2);
  });
});

describe('scroll behavior and clipping', () => {
  it('marks fixed elements and everything inside them', () => {
    layout('<div id="bar" style="position:fixed"><p id="p"></p></div><div id="a"></div>', {
      bar: box(),
      p: box(),
      a: box(),
    });
    const modes = Object.fromEntries(collect().items.map((i) => [i.element.id, i.mode]));
    expect(modes).toMatchObject({ bar: 'fixed', p: 'fixed', a: 'page' });
  });

  it('lists sticky elements as live', () => {
    layout('<div id="s" style="position:sticky"><p id="p"></p></div>', { s: box(), p: box() });
    const scene = collect();
    expect(scene.live).toEqual([scene.indexOf.get(byId('s')), scene.indexOf.get(byId('p'))]);
  });

  it('points an element at the ancestor whose overflow clips it', () => {
    layout('<div id="box" style="overflow:hidden"><p id="p"></p></div>', {
      box: box(0, 0, 100, 100),
      p: box(0, 0, 100, 300),
    });
    const scene = collect();
    const parent = scene.indexOf.get(byId('box')) as number;
    expect(scene.items[scene.indexOf.get(byId('p')) as number]?.clipParent).toBe(parent);
    expect(scene.items[parent]?.clipParent).toBe(-1);
  });

  it('does not let an absolutely positioned element be clipped', () => {
    layout(
      '<div id="box" style="overflow:hidden"><div id="abs" style="position:absolute"><p id="p"></p></div></div>',
      { box: box(), abs: box(), p: box() },
    );
    const scene = collect();
    expect(scene.items[scene.indexOf.get(byId('abs')) as number]?.clipParent).toBe(-1);
    expect(scene.items[scene.indexOf.get(byId('p')) as number]?.clipParent).toBe(-1);
  });
});

describe('labels', () => {
  it('labels only blocks from 120x28 with their label', () => {
    layout('<div id="big"></div><div id="small"></div>', {
      big: box(0, 0, 200, 80),
      small: box(0, 100, 100, 20),
    });
    const scene = collect();
    const label = (id: string) => scene.items[scene.indexOf.get(byId(id)) as number]?.label;
    expect(label('big')).toBe('div#big');
    expect(label('small')).toBeNull();
  });
});

describe('positions', () => {
  it('moves page items with the scroll and leaves fixed ones', () => {
    layout('<div id="bar" style="position:fixed"></div><div id="a"></div>', {
      bar: box(0, 0, 100, 40),
      a: box(0, 300),
    });
    const scene = collect();
    placeItems(scene.items, 0, 120);
    const at = (id: string) => scene.items[scene.indexOf.get(byId(id)) as number];
    expect(at('a')).toMatchObject({ x: 0, y: 180 });
    expect(at('bar')).toMatchObject({ x: 0, y: 0 });
  });

  it('measures an item again against the current scroll', () => {
    layout('<div id="a"></div>', { a: box(0, 300) });
    const scene = collect();
    const item = scene.items[1];
    setRect(byId('a'), box(10, 40));
    if (item) remeasureItem(item, 0, 0);
    placeItems(scene.items, 0, 0);
    expect(item).toMatchObject({ x: 10, y: 40, baseX: 10, baseY: 40 });
  });
});
