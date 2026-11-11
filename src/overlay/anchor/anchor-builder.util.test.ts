// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIMITS, SOURCE_ATTR } from '../../shared';
import { buildAnchor } from './anchor-builder.util';

function mount(html: string): void {
  document.body.innerHTML = html;
}

function el(selector: string, index = 0): Element {
  const found = document.querySelectorAll(selector)[index];
  if (!found) throw new Error(`missing ${selector}`);
  return found;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('buildAnchor basics', () => {
  it('describes a bare element and omits empty fields', () => {
    mount('<p>hello</p>');
    const anchor = buildAnchor(el('p'));
    expect(anchor.tag).toBe('p');
    expect(anchor.selector).toBe('p');
    expect(anchor.path).toEqual(['html', 'body', 'p']);
    expect(anchor.text).toBe('hello');
    for (const key of [
      'id',
      'classes',
      'role',
      'label',
      'attrs',
      'source',
      'sourceNearest',
      'sourceIndex',
      'components',
    ]) {
      expect(anchor).not.toHaveProperty(key);
    }
    expect(anchor.styles?.display).toBeDefined();
  });

  it('omits text for an element without any', () => {
    mount('<div></div>');
    expect(buildAnchor(el('div'))).not.toHaveProperty('text');
  });

  it('collects identity fields', () => {
    mount(
      '<main><button id="go" class="btn primary" role="tab" type="submit" name="x" aria-label="Send">Go</button></main>',
    );
    const anchor = buildAnchor(el('button'));
    expect(anchor).toMatchObject({
      tag: 'button',
      id: 'go',
      classes: ['btn', 'primary'],
      role: 'tab',
      label: 'Send',
      selector: '#go',
      attrs: { type: 'submit', name: 'x' },
    });
    expect(anchor.path.at(-1)).toBe('button#go');
  });

  it('chooses the accessible label from aria-label, then alt, then title', () => {
    mount('<img alt="Alt" title="Title"><i title="Only title"></i><b aria-label="A" alt="B"></b>');
    expect(buildAnchor(el('img')).label).toBe('Alt');
    expect(buildAnchor(el('i')).label).toBe('Only title');
    expect(buildAnchor(el('b')).label).toBe('A');
  });

  it('collects only meaningful attributes and trims long values', () => {
    const long = `https://example.test/${'a'.repeat(400)}`;
    mount(`<a href="${long}" data-x="1" placeholder="p" alt="">link</a>`);
    const attrs = buildAnchor(el('a')).attrs;
    expect(Object.keys(attrs ?? {}).sort()).toEqual(['href', 'placeholder']);
    const href = attrs?.href ?? '';
    expect(href.length).toBeLessThanOrEqual(200);
    expect(href.endsWith('…')).toBe(true);
  });

  it('collapses whitespace and caps the text', () => {
    mount(`<p>  one \n\t two   ${'x'.repeat(500)}</p>`);
    const text = buildAnchor(el('p')).text ?? '';
    expect(text.startsWith('one two xxx')).toBe(true);
    expect(text.length).toBe(LIMITS.anchorTextChars);
    expect(text.endsWith('…')).toBe(true);
  });

  it('works for SVG elements', () => {
    mount('<svg class="icon"><path d="M0 0"></path></svg>');
    const anchor = buildAnchor(el('path'));
    expect(anchor.tag).toBe('path');
    expect(anchor.path).toEqual(['html', 'body', 'svg.icon', 'path']);
  });
});

describe('buildAnchor geometry and styles', () => {
  it('reports the rect in document coordinates', () => {
    mount('<div></div>');
    const target = el('div');
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
      x: 10,
      y: 20,
      width: 30,
      height: 40,
    } as DOMRect);
    Object.defineProperty(window, 'scrollX', { value: 5, configurable: true });
    Object.defineProperty(window, 'scrollY', { value: 100, configurable: true });
    expect(buildAnchor(target).rect).toEqual({ x: 15, y: 120, width: 30, height: 40 });
    Object.defineProperty(window, 'scrollX', { value: 0, configurable: true });
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('includes key computed styles', () => {
    mount('<div style="padding:4px;font-size:20px;color:red"></div>');
    const styles = buildAnchor(el('div')).styles;
    expect(styles).toMatchObject({ padding: '4px', 'font-size': '20px' });
    expect(styles?.color).toBeDefined();
  });

  it('adds direction and alignment for flex containers', () => {
    mount(
      '<div style="display:flex;flex-direction:column;justify-content:center;align-items:flex-end;gap:8px"></div>',
    );
    expect(buildAnchor(el('div')).styles).toMatchObject({
      display: 'flex',
      'flex-direction': 'column',
      'justify-content': 'center',
      'align-items': 'flex-end',
      gap: '8px',
    });
  });

  it('adds flow and alignment for grid containers', () => {
    mount('<div style="display:grid;grid-auto-flow:column;align-items:center"></div>');
    const styles = buildAnchor(el('div')).styles;
    expect(styles?.display).toBe('grid');
    expect(styles?.['grid-auto-flow']).toBe('column');
    expect(styles?.['align-items']).toBe('center');
  });

  it('leaves flex properties out for other displays', () => {
    mount('<div style="display:block;flex-direction:column"></div>');
    expect(buildAnchor(el('div')).styles).not.toHaveProperty('flex-direction');
  });
});

describe('buildAnchor source mapping', () => {
  it('records the own source and no nearest one', () => {
    mount(
      `<section ${SOURCE_ATTR}="src/S.tsx:1:1"><p ${SOURCE_ATTR}="src/P.tsx:5:3">x</p></section>`,
    );
    const anchor = buildAnchor(el('p'));
    expect(anchor.source).toEqual({ file: 'src/P.tsx', line: 5, column: 3 });
    expect(anchor).not.toHaveProperty('sourceNearest');
    expect(anchor).not.toHaveProperty('sourceIndex');
  });

  it('records the nearest source with distance when the element has none', () => {
    mount(`<section ${SOURCE_ATTR}="src/S.tsx:1:1"><div><p>x</p></div></section>`);
    const anchor = buildAnchor(el('p'));
    expect(anchor).not.toHaveProperty('source');
    expect(anchor.sourceNearest).toEqual({ file: 'src/S.tsx', line: 1, column: 1, distance: 2 });
  });

  it('numbers rows rendered by a loop', () => {
    mount(
      `<ul>${['a', 'b', 'c'].map((t) => `<li ${SOURCE_ATTR}="src/List.tsx:9:7">${t}</li>`).join('')}</ul>`,
    );
    expect(buildAnchor(el('li', 1)).sourceIndex).toBe(1);
    expect(buildAnchor(el('li', 2)).selector).toContain('nth-of-type(3)');
  });

  it('adds the component chain from the fiber', () => {
    mount('<p>x</p>');
    const target = el('p');
    const app = () => {};
    Object.defineProperty(app, 'name', { value: 'App' });
    Object.defineProperty(target, '__reactFiber$x', {
      value: { type: 'p', return: { type: app, return: null } },
      enumerable: true,
    });
    expect(buildAnchor(target).components).toEqual(['App']);
  });
});
