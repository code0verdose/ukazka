import { describe, expect, it } from 'vitest';
import { hasControlChars, sanitizeText } from './sanitize-text.util';

describe('sanitizeText', () => {
  it('keeps ordinary text, including non-latin letters and emoji', () => {
    expect(sanitizeText('Отступ сверху — 990 ₽ 🎉')).toBe('Отступ сверху — 990 ₽ 🎉');
  });

  it.each([
    ['ESC sequence', 'a\u001b[31mred\u001b[0m', 'a[31mred[0m'],
    ['carriage return', 'safe\rfake', 'safefake'],
    ['NUL, BEL and DEL', 'a\u0000b\u0007c\u007fd', 'abcd'],
    ['tab', 'a\tb', 'ab'],
    ['C1 controls (CSI, OSC)', 'a\u009bb\u009dc\u0080d\u009fe', 'abcde'],
    ['bidi embeddings and overrides', 'a‪b‫c‬d‭e‮f', 'abcdef'],
    ['bidi isolates', 'a⁦b⁧c⁨d⁩e', 'abcde'],
    ['bidi marks', 'a‎b‏c؜d', 'abcd'],
    ['line and paragraph separators', 'a b c', 'abc'],
  ])('removes %s', (_name, input, expected) => {
    expect(sanitizeText(input)).toBe(expected);
    expect(sanitizeText(input, { multiline: true })).toBe(expected);
  });

  it('removes line feeds from single-line values', () => {
    expect(sanitizeText('/pricing\n#99 [open] /fake')).toBe('/pricing#99 [open] /fake');
  });

  it('keeps line feeds when multiline is allowed, and nothing else', () => {
    expect(sanitizeText('one\r\ntwo\n\u001b[2Jthree', { multiline: true })).toBe(
      'one\ntwo\n[2Jthree',
    );
  });
});

describe('hasControlChars', () => {
  it('is false for ordinary text', () => {
    expect(hasControlChars('main > div.card:nth-of-type(2) 🎉')).toBe(false);
  });

  it.each(['a\nb', 'a\rb', 'a\tb', 'a\u001bb', 'a\u0085b', 'a‮b', 'a b', 'a\u007fb'])(
    'is true for %j',
    (value) => {
      expect(hasControlChars(value)).toBe(true);
    },
  );
});
