// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { SOURCE_ATTR } from '../../shared';
import { buildAnchor } from './anchor-builder.util';
import { resolveAnchor } from './anchor-resolver.util';

function mount(html: string): void {
  document.body.innerHTML = html;
}

function el(selector: string, index = 0): Element {
  const found = document.querySelectorAll(selector)[index];
  if (!found) throw new Error(`missing ${selector}`);
  return found;
}

const rows = (texts: string[]) =>
  `<ul>${texts.map((t) => `<li ${SOURCE_ATTR}="src/List.tsx:9:7">${t}</li>`).join('')}</ul>`;

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('resolveAnchor by source', () => {
  it('finds the row by source and index even after its text changed', () => {
    mount(rows(['a', 'b', 'c']));
    const anchor = buildAnchor(el('li', 1));
    mount(rows(['a', 'changed', 'c']));
    expect(resolveAnchor(anchor)).toBe(el('li', 1));
  });

  it('finds a unique source without an index', () => {
    mount(`<div><p ${SOURCE_ATTR}="src/P.tsx:3:3">x</p></div>`);
    const anchor = buildAnchor(el('p'));
    mount(`<section><article><p ${SOURCE_ATTR}="src/P.tsx:3:3">moved</p></article></section>`);
    expect(resolveAnchor(anchor)).toBe(el('p'));
  });

  it('falls through when the indexed row no longer exists', () => {
    mount(rows(['a', 'b', 'c']));
    const anchor = { ...buildAnchor(el('li', 2)), selector: '#gone' };
    mount(rows(['a']));
    expect(resolveAnchor(anchor)).toBeNull();
  });

  it('falls through when the source tag differs', () => {
    mount(`<p ${SOURCE_ATTR}="src/P.tsx:3:3" id="keep">x</p>`);
    const anchor = buildAnchor(el('p'));
    mount(`<div ${SOURCE_ATTR}="src/P.tsx:3:3">x</div>`);
    expect(resolveAnchor(anchor)).toBeNull();
  });

  it('does not guess when the source became ambiguous and there is no index', () => {
    mount(`<p ${SOURCE_ATTR}="src/P.tsx:3:3">x</p>`);
    const anchor = { ...buildAnchor(el('p')), selector: '#none', path: ['nothing'] };
    mount(rows(['a', 'b']).replaceAll('li', 'p'));
    expect(resolveAnchor(anchor)).toBeNull();
  });
});

describe('resolveAnchor by selector', () => {
  it('finds the element by its selector', () => {
    mount('<main><button id="go">Go</button></main>');
    const anchor = buildAnchor(el('button'));
    mount('<div><button id="go">Different</button></div>');
    expect(resolveAnchor(anchor)).toBe(el('button'));
  });

  it('requires the tag to match', () => {
    mount('<button id="go">Go</button>');
    const anchor = buildAnchor(el('button'));
    mount('<a id="go">Go</a>');
    expect(resolveAnchor(anchor)).toBeNull();
  });

  it('does not take an ambiguous match', () => {
    mount('<p class="a">x</p>');
    const anchor = { ...buildAnchor(el('p')), path: ['nothing'] };
    mount('<p class="a">x</p><p class="a">y</p>');
    expect(resolveAnchor(anchor)).toBeNull();
  });

  it('survives an invalid selector', () => {
    mount('<p>x</p>');
    const anchor = { ...buildAnchor(el('p')), selector: '###', path: ['html', 'nope'] };
    expect(resolveAnchor(anchor)).toBeNull();
  });

  it('ignores the overlay host', () => {
    mount('<ukazka-root></ukazka-root>');
    const anchor = {
      ...buildAnchor(el('body')),
      tag: 'ukazka-root',
      selector: 'ukazka-root',
      path: [],
    };
    expect(resolveAnchor(anchor)).toBeNull();
  });
});

describe('resolveAnchor by path and text', () => {
  const base = buildAnchor(
    (() => {
      mount('<section class="box"><div class="row"><span class="x">needle</span></div></section>');
      return el('span');
    })(),
  );

  it('uses the path when the selector no longer matches', () => {
    mount('<section class="box"><div class="row"><span class="x">needle</span></div></section>');
    const anchor = { ...base, selector: '#vanished' };
    expect(resolveAnchor(anchor)).toBe(el('span'));
  });

  it('checks the text among several path matches', () => {
    mount(
      '<section class="box"><div class="row"><span class="x">other</span></div>' +
        '<div class="row"><span class="x">needle</span></div></section>',
    );
    const anchor = { ...base, selector: '#vanished' };
    expect(resolveAnchor(anchor)).toBe(el('span', 1));
  });

  it('returns null when the text is gone', () => {
    mount('<section class="box"><div class="row"><span class="x">else</span></div></section>');
    expect(resolveAnchor({ ...base, selector: '#vanished' })).toBeNull();
  });

  it('accepts a single path match when the anchor has no text', () => {
    mount('<section class="box"><div class="row"><span class="x"></span></div></section>');
    const { text: _text, ...withoutText } = base;
    expect(resolveAnchor({ ...withoutText, selector: '#vanished' })).toBe(el('span'));
  });

  it('refuses several path matches when the anchor has no text', () => {
    mount(
      '<section class="box"><div class="row"><span class="x"></span></div>' +
        '<div class="row"><span class="x"></span></div></section>',
    );
    const { text: _text, ...withoutText } = base;
    expect(resolveAnchor({ ...withoutText, selector: '#vanished' })).toBeNull();
  });

  it('returns null when the path does not match', () => {
    mount('<section class="box"><span class="x">needle</span></section>');
    expect(resolveAnchor({ ...base, selector: '#vanished' })).toBeNull();
  });
});

describe('resolveAnchor with a custom root', () => {
  it('searches only inside the root', () => {
    mount('<div id="a"><p class="k">x</p></div><div id="b"></div>');
    const anchor = buildAnchor(el('p'));
    expect(resolveAnchor(anchor, el('#a'))).toBe(el('p'));
    expect(resolveAnchor(anchor, el('#b'))).toBeNull();
  });
});
