// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { buildSelector } from './selector.util';

function mount(html: string): void {
  document.body.innerHTML = html;
}

function pick(selector: string, index = 0): Element {
  const el = document.querySelectorAll(selector)[index];
  if (!el) throw new Error(`no element for ${selector}`);
  return el;
}

function expectUnique(el: Element): string {
  const selector = buildSelector(el);
  const found = document.querySelectorAll(selector);
  expect(found.length).toBe(1);
  expect(found[0]).toBe(el);
  return selector;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

it('uses a stable id', () => {
  mount('<main><button id="submit">Go</button></main>');
  expect(buildSelector(pick('button'))).toBe('#submit');
});

it('escapes ids that need it', () => {
  mount('<div id="a.b">x</div>');
  expect(buildSelector(pick('div'))).toBe('#a\\.b');
});

it('skips generated ids and falls back to tag and classes', () => {
  mount('<div id=":r1:" class="card">x</div>');
  expect(buildSelector(pick('div'))).toBe('div.card');
});

it('ignores a duplicated id', () => {
  mount('<p id="dup" class="a">1</p><p id="dup" class="b">2</p>');
  expect(expectUnique(pick('p', 1))).toBe('p.b');
});

it('drops unstable classes', () => {
  mount('<div class="_card_1a2b3_12 css-1abcd m_8d3f2dd7 jsx-123 sc-abc stable">x</div>');
  expect(buildSelector(pick('div'))).toBe('div.stable');
});

it('uses a bare tag when it is already unique', () => {
  mount('<main><h1>Title</h1><p>text</p></main>');
  expect(buildSelector(pick('h1'))).toBe('h1');
});

it('adds :nth-of-type when siblings are indistinguishable', () => {
  mount('<ul><li class="item">a</li><li class="item">b</li><li class="item">c</li></ul>');
  const selector = expectUnique(pick('li', 1));
  expect(selector).toContain(':nth-of-type(2)');
});

it('does not add nth when a class tells siblings apart', () => {
  mount('<ul><li class="item">a</li><li class="item active">b</li></ul>');
  expect(buildSelector(pick('li', 1))).toBe('li.item.active');
});

it('climbs to ancestors until the selector is unique', () => {
  mount(
    '<section class="a"><div class="row"><span class="x">1</span></div></section>' +
      '<section class="b"><div class="row"><span class="x">2</span></div></section>',
  );
  const selector = expectUnique(pick('span', 1));
  expect(selector).toBe('section.b > div.row > span.x');
});

it('stops climbing at an ancestor with a stable id', () => {
  mount(
    '<div id="app"><ul><li>a</li><li>b</li></ul></div><div id="other"><ul><li>c</li><li>d</li></ul></div>',
  );
  const selector = expectUnique(pick('li', 1));
  expect(selector.startsWith('#app')).toBe(true);
});

it('ignores the overlay host when counting', () => {
  mount('<div>1</div><ukazka-root><div>2</div></ukazka-root>');
  expect(buildSelector(pick('div'))).toBe('div');
});

it('works inside a shadow root of the page', () => {
  mount('<div id="host"></div>');
  const host = pick('#host');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = '<p>a</p><p>b</p>';
  const target = shadow.querySelectorAll('p')[1] as Element;
  const selector = buildSelector(target);
  expect(selector).toBe('p:nth-of-type(2)');
  expect(shadow.querySelectorAll(selector).length).toBe(1);
  expect(shadow.querySelector(selector)).toBe(target);
});

it('handles the root elements', () => {
  mount('<p>x</p>');
  expect(buildSelector(document.body)).toBe('body');
  expect(buildSelector(document.documentElement)).toBe('html');
});

it('falls back to the element path when the root element itself is selected', () => {
  const detached = document.createElement('div');
  expect(buildSelector(detached)).toBe('div');
});

it('falls back to :nth-child when the short selector cannot be verified', () => {
  const fragment = document.createElement('template').content;
  const list = document.createElement('ul');
  list.innerHTML = '<li>a</li><li>b</li>';
  fragment.append(list);
  const second = list.children[1] as Element;
  // The element lives in a document fragment: its siblings are still told apart.
  expect(buildSelector(second)).toBe('li:nth-of-type(2)');
});

it('produces a structural path for an element no short selector can single out', () => {
  mount('<ukazka-root><b>x</b></ukazka-root>');
  const selector = buildSelector(pick('b'));
  expect(selector.startsWith('html > body')).toBe(true);
  expect(selector).toContain(':nth-child(');
});
