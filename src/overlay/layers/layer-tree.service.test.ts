// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLayerTree } from './layer-tree.service';

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const accept = vi.fn(
  (el: Element) => el.localName !== 'script' && el.localName !== 'head' && el.id !== 'mine',
);

function make() {
  return createLayerTree({ root: document.documentElement, accept });
}
const names = (tree: ReturnType<typeof make>) =>
  tree.rows().map((row) => row.element.id || row.element.localName);

beforeEach(() => {
  accept.mockClear();
  document.body.innerHTML = `
    <div id="a"><p id="a1"><b id="deep"></b></p><p id="a2"></p></div>
    <div id="b"></div>
    <script id="s"></script>
    <div id="mine"></div>
    <svg id="icon"><path id="path"></path></svg>`;
});

describe('initial rows', () => {
  it('shows html and body opened, without service tags and overlay nodes', () => {
    expect(names(make())).toEqual(['html', 'body', 'a', 'b', 'icon']);
  });

  it('reports depth, parent, siblings and whether a row can open', () => {
    const rows = make().rows();
    const a = rows[2];
    expect(a).toMatchObject({
      depth: 2,
      parentIndex: 1,
      posInSet: 1,
      setSize: 3,
      hasChildren: true,
      expanded: false,
    });
    expect(rows[3]).toMatchObject({ hasChildren: false, posInSet: 2 });
    expect(rows[1]).toMatchObject({ expanded: true, parentIndex: 0 });
  });

  it('treats an svg as a leaf', () => {
    expect(make().rows().at(-1)).toMatchObject({ hasChildren: false });
  });
});

describe('lazy expansion', () => {
  it('builds children only when a node opens', () => {
    const tree = make();
    tree.rows();
    expect(accept.mock.calls.some(([el]) => el === byId('a2'))).toBe(false);
    expect(accept.mock.calls.some(([el]) => el === byId('deep'))).toBe(false);
    tree.expand(byId('a'));
    expect(names(tree)).toEqual(['html', 'body', 'a', 'a1', 'a2', 'b', 'icon']);
  });

  it('collapses and toggles', () => {
    const tree = make();
    tree.expand(byId('a'));
    tree.collapse(byId('a'));
    expect(names(tree)).toEqual(['html', 'body', 'a', 'b', 'icon']);
    tree.toggle(byId('a'));
    expect(tree.isExpanded(byId('a'))).toBe(true);
  });

  it('returns the same rows until something changes', () => {
    const tree = make();
    const before = tree.rows();
    expect(tree.rows()).toBe(before);
    tree.expand(byId('a'));
    expect(tree.rows()).not.toBe(before);
  });

  it('cannot open a leaf', () => {
    const tree = make();
    tree.expand(byId('b'));
    expect(tree.isExpanded(byId('b'))).toBe(false);
  });
});

describe('reveal', () => {
  it('opens every ancestor and returns the row index', () => {
    const tree = make();
    expect(tree.reveal(byId('deep'))).toBe(4);
    expect(names(tree)).toEqual(['html', 'body', 'a', 'a1', 'deep', 'a2', 'b', 'icon']);
    expect(tree.indexOf(byId('deep'))).toBe(4);
  });

  it('resolves an element inside an svg to the svg', () => {
    const tree = make();
    tree.reveal(byId('path'));
    expect(tree.indexOf(byId('path'))).toBe(-1);
    expect(tree.indexOf(byId('icon'))).toBeGreaterThan(-1);
  });

  it('resolves a hidden element to its nearest shown ancestor', () => {
    const tree = make();
    byId('mine').innerHTML = '<i id="inside"></i>';
    expect(tree.reveal(byId('inside'))).toBe(1);
  });

  it('returns -1 for an element outside the tree', () => {
    const outside = document.createElement('div');
    expect(make().reveal(outside)).toBe(-1);
  });
});

describe('refresh after DOM changes', () => {
  it('keeps opened nodes, drops removed ones and picks up new children', () => {
    const tree = make();
    tree.reveal(byId('deep'));
    byId('a2').remove();
    const extra = document.createElement('section');
    extra.id = 'extra';
    byId('a').append(extra);
    tree.refresh();
    expect(names(tree)).toEqual(['html', 'body', 'a', 'a1', 'deep', 'extra', 'b', 'icon']);
    byId('a1').remove();
    tree.refresh();
    expect(names(tree)).toEqual(['html', 'body', 'a', 'extra', 'b', 'icon']);
    expect(tree.isExpanded(byId('a1'))).toBe(false);
  });
});
