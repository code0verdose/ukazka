// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { cssEscape } from './css-escape.util';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('escapes special characters with the native implementation', () => {
  expect(cssEscape('a:b')).toBe('a\\:b');
});

it('falls back to a manual implementation when CSS.escape is missing', () => {
  vi.stubGlobal('CSS', undefined);
  expect(cssEscape('plain-name_1')).toBe('plain-name_1');
  expect(cssEscape('a:b.c')).toBe('a\\:b\\.c');
  expect(cssEscape('1abc')).toBe('\\31 abc');
  expect(cssEscape('-1a')).toBe('-\\31 a');
  expect(cssEscape('-')).toBe('\\-');
  expect(cssEscape('a\u0000b')).toBe('a�b');
  expect(cssEscape('a\u0001b')).toBe('a\\1 b');
  expect(cssEscape('w-1/2')).toBe('w-1\\/2');
  expect(cssEscape('привет')).toBe('привет');
});
