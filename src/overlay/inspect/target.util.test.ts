// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { resolveTarget } from './target.util';

const SVG_NS = 'http://www.w3.org/2000/svg';
const never = () => false;

beforeEach(() => {
  document.body.innerHTML = '';
});

function html(tag: string, parent: Element = document.body): HTMLElement {
  const el = document.createElement(tag);
  parent.append(el);
  return el;
}

describe('resolveTarget', () => {
  it('returns none for an empty hit stack', () => {
    expect(resolveTarget([], never)).toEqual({ kind: 'none' });
  });

  it('picks the topmost element', () => {
    const outer = html('div');
    const inner = html('span', outer);
    expect(resolveTarget([inner, outer], never)).toEqual({ kind: 'element', element: inner });
  });

  it('reports the overlay when it is the topmost hit, so the highlight can freeze', () => {
    const host = html('ukazka-root');
    const page = html('div');
    expect(resolveTarget([host, page], (n) => n === host)).toEqual({ kind: 'overlay' });
  });

  it('skips overlay nodes that are not on top', () => {
    const page = html('div');
    const host = html('ukazka-root');
    expect(resolveTarget([page, host], (n) => n === host)).toEqual({
      kind: 'element',
      element: page,
    });
  });

  it('skips service tags and takes the next element', () => {
    const div = html('div');
    const script = html('script', div);
    const style = html('style', div);
    expect(resolveTarget([script, style, div], never)).toEqual({ kind: 'element', element: div });
  });

  it('gives none when only service tags are hit', () => {
    expect(resolveTarget([html('script')], never)).toEqual({ kind: 'none' });
  });

  it('collapses anything inside an svg into the outermost svg', () => {
    const outer = document.createElementNS(SVG_NS, 'svg');
    const inner = document.createElementNS(SVG_NS, 'svg');
    const g = document.createElementNS(SVG_NS, 'g');
    const path = document.createElementNS(SVG_NS, 'path');
    g.append(path);
    inner.append(g);
    outer.append(inner);
    document.body.append(outer);
    expect(resolveTarget([path, g, inner, outer], never)).toEqual({
      kind: 'element',
      element: outer,
    });
    expect(resolveTarget([outer], never)).toEqual({ kind: 'element', element: outer });
  });

  it('keeps html placed inside foreignObject', () => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    const foreign = document.createElementNS(SVG_NS, 'foreignObject');
    const div = document.createElement('div');
    foreign.append(div);
    svg.append(foreign);
    document.body.append(svg);
    expect(resolveTarget([div, foreign, svg], never)).toEqual({ kind: 'element', element: div });
  });
});
