// @vitest-environment happy-dom
import { beforeEach, expect, it } from 'vitest';
import { elementLabel } from './element-label.util';

beforeEach(() => {
  document.body.innerHTML = '';
});

function make(html: string): Element {
  document.body.innerHTML = html;
  return document.body.firstElementChild as Element;
}

it('uses the tag alone when nothing is stable', () => {
  expect(elementLabel(make('<section></section>'))).toBe('section');
});

it('prefers a stable id', () => {
  expect(elementLabel(make('<button id="submit" class="btn"></button>'))).toBe('button#submit');
});

it('falls back to the first stable class', () => {
  expect(elementLabel(make('<div class="css-1abcd card wide"></div>'))).toBe('div.card');
});

it('prefers a Mantine component class over other stable classes', () => {
  expect(
    elementLabel(
      make('<a class="mantine-focus-auto mantine-active m_77c9d27d mantine-Button-root"></a>'),
    ),
  ).toBe('a.mantine-Button-root');
});

it('skips Mantine state classes when another stable class exists', () => {
  expect(elementLabel(make('<a class="mantine-focus-always mantine-active card"></a>'))).toBe(
    'a.card',
  );
});

it('keeps a Mantine state class when it is all there is', () => {
  expect(elementLabel(make('<a class="mantine-focus-auto"></a>'))).toBe('a.mantine-focus-auto');
});

it('keeps the original order among ordinary classes', () => {
  expect(elementLabel(make('<div class="x-first mantine-lowercase y-second"></div>'))).toBe(
    'div.x-first',
  );
});

it('ignores a generated id', () => {
  expect(elementLabel(make('<div id=":r1:" class="card"></div>'))).toBe('div.card');
});
