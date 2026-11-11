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

it('ignores a generated id', () => {
  expect(elementLabel(make('<div id=":r1:" class="card"></div>'))).toBe('div.card');
});
