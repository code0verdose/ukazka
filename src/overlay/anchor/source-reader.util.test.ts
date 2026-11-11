// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { SOURCE_ATTR } from '../../shared';
import {
  findNearestSource,
  findSourceElements,
  readSource,
  sourceIndexOf,
} from './source-reader.util';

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

describe('readSource', () => {
  it('parses path, line and column', () => {
    mount(`<div ${SOURCE_ATTR}="src/App.tsx:12:5"></div>`);
    expect(readSource(el('div'))).toEqual({ file: 'src/App.tsx', line: 12, column: 5 });
  });

  it('parses from the end so the path may contain colons', () => {
    mount(`<div ${SOURCE_ATTR}="C:/work/app/src/App.tsx:3:9"></div>`);
    expect(readSource(el('div'))).toEqual({ file: 'C:/work/app/src/App.tsx', line: 3, column: 9 });
  });

  it.each([
    '',
    'garbage',
    'src/App.tsx',
    'src/App.tsx:12',
    'src/App.tsx:a:b',
    ':1:2',
    'src/App.tsx:0:1',
    'src/App.tsx:1:0',
    'src/App.tsx:-1:2',
    'src/App.tsx:1.5:2',
  ])('returns null for %j', (value) => {
    mount(`<div ${SOURCE_ATTR}="${value}"></div>`);
    expect(readSource(el('div'))).toBeNull();
  });

  it('returns null without the attribute', () => {
    mount('<div></div>');
    expect(readSource(el('div'))).toBeNull();
  });

  it('understands the Astro dev attributes', () => {
    mount(
      '<div data-astro-source-file="/proj/src/pages/index.astro" data-astro-source-loc="14:7"></div>',
    );
    expect(readSource(el('div'))).toEqual({
      file: '/proj/src/pages/index.astro',
      line: 14,
      column: 7,
    });
  });

  it('ignores incomplete or malformed Astro attributes', () => {
    mount(
      '<div data-astro-source-file="a.astro"></div>' +
        '<div data-astro-source-loc="1:2"></div>' +
        '<div data-astro-source-file="a.astro" data-astro-source-loc="x"></div>' +
        '<div data-astro-source-file="" data-astro-source-loc="1:2"></div>',
    );
    for (let i = 0; i < 4; i++) expect(readSource(el('div', i))).toBeNull();
  });

  it('prefers its own attribute over Astro ones', () => {
    mount(
      `<div ${SOURCE_ATTR}="src/A.tsx:1:1" data-astro-source-file="b.astro" data-astro-source-loc="2:2"></div>`,
    );
    expect(readSource(el('div'))?.file).toBe('src/A.tsx');
  });
});

describe('findNearestSource', () => {
  it('measures the distance in steps up', () => {
    mount(`<section ${SOURCE_ATTR}="src/S.tsx:4:3"><div><p><b>x</b></p></div></section>`);
    expect(findNearestSource(el('b'))).toEqual({
      file: 'src/S.tsx',
      line: 4,
      column: 3,
      distance: 3,
    });
  });

  it('is found for the direct parent at distance 1', () => {
    mount(`<ul ${SOURCE_ATTR}="src/L.tsx:2:2"><li>a</li></ul>`);
    expect(findNearestSource(el('li'))?.distance).toBe(1);
  });

  it('skips ancestors with a malformed attribute', () => {
    mount(`<main ${SOURCE_ATTR}="src/M.tsx:1:1"><div ${SOURCE_ATTR}="bad"><i>x</i></div></main>`);
    expect(findNearestSource(el('i'))).toMatchObject({ file: 'src/M.tsx', distance: 2 });
  });

  it('returns null when no ancestor has a source', () => {
    mount('<div><i>x</i></div>');
    expect(findNearestSource(el('i'))).toBeNull();
  });
});

describe('sourceIndexOf', () => {
  it('numbers elements that share a source value, from zero', () => {
    mount(
      `<ul>${[1, 2, 3].map(() => `<li ${SOURCE_ATTR}="src/List.tsx:9:7">r</li>`).join('')}</ul>` +
        `<p ${SOURCE_ATTR}="src/Other.tsx:1:1">x</p>`,
    );
    expect(sourceIndexOf(el('li', 0))).toBe(0);
    expect(sourceIndexOf(el('li', 2))).toBe(2);
  });

  it('is undefined when the value is unique', () => {
    mount(`<p ${SOURCE_ATTR}="src/Other.tsx:1:1">x</p>`);
    expect(sourceIndexOf(el('p'))).toBeUndefined();
  });

  it('is undefined for an element without a source', () => {
    mount('<p>x</p>');
    expect(sourceIndexOf(el('p'))).toBeUndefined();
  });

  it('works for Astro attributes too', () => {
    mount(
      '<i data-astro-source-file="a.astro" data-astro-source-loc="1:1"></i>' +
        '<i data-astro-source-file="a.astro" data-astro-source-loc="1:1"></i>',
    );
    expect(sourceIndexOf(el('i', 1))).toBe(1);
  });
});

describe('findSourceElements', () => {
  it('lists elements by source in document order', () => {
    mount(
      `<b ${SOURCE_ATTR}="a.tsx:1:1"></b><i ${SOURCE_ATTR}="a.tsx:1:1"></i><u ${SOURCE_ATTR}="a.tsx:2:1"></u>`,
    );
    const found = findSourceElements(document, { file: 'a.tsx', line: 1, column: 1 });
    expect(found.map((node) => node.localName)).toEqual(['b', 'i']);
  });
});
