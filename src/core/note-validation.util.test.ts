import { describe, expect, it } from 'vitest';
import { LIMITS, UkazkaError } from '../shared';
import { validCreateInput } from './note-input.fixture';
import { parseCreateNoteInput, parseUserAction } from './note-validation.util';

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    return error instanceof UkazkaError ? error.code : 'not-ukazka-error';
  }
  return undefined;
}

describe('parseCreateNoteInput', () => {
  it('accepts a complete valid payload unchanged', () => {
    const input = validCreateInput();
    expect(parseCreateNoteInput(structuredClone(input))).toEqual(input);
  });

  it('drops unknown fields at every level', () => {
    const raw = structuredClone(validCreateInput()) as unknown as Record<string, unknown>;
    raw.evil = 1;
    (raw.anchor as Record<string, unknown>).evil = 2;
    (raw.page as Record<string, unknown>).evil = 3;
    const parsed = parseCreateNoteInput(raw) as unknown as Record<string, unknown>;
    expect(parsed).not.toHaveProperty('evil');
    expect(parsed.anchor).not.toHaveProperty('evil');
    expect(parsed.page).not.toHaveProperty('evil');
  });

  it('truncates anchor.text to the limit', () => {
    const input = validCreateInput();
    input.anchor.text = 'x'.repeat(LIMITS.anchorTextChars + 50);
    expect(parseCreateNoteInput(input).anchor.text).toHaveLength(LIMITS.anchorTextChars);
  });

  it.each([
    ['not an object', 'text'],
    ['null', null],
    ['an array', []],
  ])('rejects %s', (_name, raw) => {
    expect(codeOf(() => parseCreateNoteInput(raw))).toBe('bad_request');
  });

  it('rejects missing or mistyped required fields', () => {
    const noText = { ...validCreateInput(), text: 5 };
    const noAnchor = { ...validCreateInput(), anchor: undefined };
    const badRect = validCreateInput();
    (badRect.anchor.rect as unknown as Record<string, unknown>).width = 'wide';
    const noSelector = validCreateInput();
    (noSelector.anchor as unknown as Record<string, unknown>).selector = undefined;
    for (const raw of [noText, noAnchor, badRect, noSelector]) {
      expect(codeOf(() => parseCreateNoteInput(raw))).toBe('bad_request');
    }
  });

  it('rejects non-finite numbers and out-of-range viewport', () => {
    const input = validCreateInput();
    input.viewport.width = Number.POSITIVE_INFINITY;
    expect(codeOf(() => parseCreateNoteInput(input))).toBe('bad_request');
    const huge = validCreateInput();
    huge.viewport.height = 1e9;
    expect(codeOf(() => parseCreateNoteInput(huge))).toBe('bad_request');
  });

  it('bounds strings and arrays so a file cannot be inflated', () => {
    const longSelector = validCreateInput();
    longSelector.anchor.selector = 's'.repeat(5000);
    const longPath = validCreateInput();
    longPath.anchor.path = Array.from({ length: 500 }, () => 'div');
    const manyStyles = validCreateInput();
    manyStyles.anchor.styles = Object.fromEntries(
      Array.from({ length: 500 }, (_, i) => [`p${i}`, 'v']),
    );
    const longValue = validCreateInput();
    longValue.anchor.attrs = { href: 'h'.repeat(100_000) };
    const longPage = validCreateInput();
    longPage.page.url = 'u'.repeat(100_000);
    for (const input of [longSelector, longPath, manyStyles, longValue, longPage]) {
      expect(codeOf(() => parseCreateNoteInput(input))).toBe('bad_request');
    }
  });

  it('rejects non-string items in string lists and records', () => {
    const input = validCreateInput();
    (input.anchor as unknown as Record<string, unknown>).classes = ['a', 7];
    expect(codeOf(() => parseCreateNoteInput(input))).toBe('bad_request');
    const styles = validCreateInput();
    (styles.anchor as unknown as Record<string, unknown>).styles = { color: 1 };
    expect(codeOf(() => parseCreateNoteInput(styles))).toBe('bad_request');
  });

  it('keeps nearest source and component chain', () => {
    const input = validCreateInput();
    input.anchor.sourceNearest = { file: 'a.tsx', line: 1, column: 2, distance: 3 };
    input.anchor.components = ['Card', 'List'];
    input.anchor.sourceIndex = 2;
    const parsed = parseCreateNoteInput(structuredClone(input));
    expect(parsed.anchor.sourceNearest).toEqual({ file: 'a.tsx', line: 1, column: 2, distance: 3 });
    expect(parsed.anchor.components).toEqual(['Card', 'List']);
    expect(parsed.anchor.sourceIndex).toBe(2);
  });

  it('does not let a __proto__ key pollute records', () => {
    const raw = JSON.parse(
      JSON.stringify(validCreateInput()).replace(
        '"display":"flex"',
        '"__proto__":"x","display":"flex"',
      ),
    );
    const parsed = parseCreateNoteInput(raw);
    expect(Object.getPrototypeOf(parsed.anchor.styles)).toBe(Object.prototype);
    expect(Object.keys(parsed.anchor.styles ?? {})).toContain('display');
  });

  it('passes attachments through for later inspection', () => {
    const input = {
      ...validCreateInput(),
      attachments: [{ mime: 'image/png', dataBase64: 'AAAA', x: 1 }],
    };
    expect(parseCreateNoteInput(input).attachments).toEqual([
      { mime: 'image/png', dataBase64: 'AAAA' },
    ]);
  });
});

describe('parseUserAction', () => {
  it('parses every developer action', () => {
    expect(parseUserAction({ type: 'accept' })).toEqual({ type: 'accept' });
    expect(parseUserAction({ type: 'dismiss', extra: 1 })).toEqual({ type: 'dismiss' });
    expect(parseUserAction({ type: 'edit', text: 'new' })).toEqual({ type: 'edit', text: 'new' });
    expect(parseUserAction({ type: 'reply', text: 'ok' })).toEqual({ type: 'reply', text: 'ok' });
    expect(
      parseUserAction({
        type: 'reopen',
        text: 'again',
        attachments: [{ mime: 'a', dataBase64: 'b' }],
      }),
    ).toEqual({ type: 'reopen', text: 'again', attachments: [{ mime: 'a', dataBase64: 'b' }] });
  });

  it('refuses agent actions with forbidden', () => {
    for (const type of ['start', 'resolve', 'ask']) {
      expect(codeOf(() => parseUserAction({ type, text: 'x' }))).toBe('forbidden');
    }
  });

  it('rejects unknown types, missing text and wrong shapes with bad_request', () => {
    expect(codeOf(() => parseUserAction({ type: 'explode' }))).toBe('bad_request');
    expect(codeOf(() => parseUserAction({ type: 'reply' }))).toBe('bad_request');
    expect(codeOf(() => parseUserAction({ type: 'edit', text: 3 }))).toBe('bad_request');
    expect(codeOf(() => parseUserAction(null))).toBe('bad_request');
    expect(codeOf(() => parseUserAction({}))).toBe('bad_request');
  });
});
