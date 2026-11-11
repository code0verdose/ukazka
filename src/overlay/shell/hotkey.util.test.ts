// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { formatHotkey, isTextEntry, matchesHotkey, parseHotkey } from './hotkey.util';

function keyEvent(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent('keydown', init);
}

describe('parseHotkey', () => {
  it('parses modifiers and a letter into an event.code', () => {
    expect(parseHotkey('Alt+U')).toEqual({
      code: 'KeyU',
      alt: true,
      ctrl: false,
      shift: false,
      meta: false,
    });
  });

  it('understands aliases, digits and explicit codes, ignoring case and spaces', () => {
    expect(parseHotkey(' ctrl + SHIFT + k ')).toMatchObject({
      code: 'KeyK',
      ctrl: true,
      shift: true,
    });
    expect(parseHotkey('Option+5')).toMatchObject({ code: 'Digit5', alt: true });
    expect(parseHotkey('Cmd+Slash')).toMatchObject({ code: 'Slash', meta: true });
    expect(parseHotkey('Alt+F2')).toMatchObject({ code: 'F2' });
  });

  it('rejects empty or key-less definitions', () => {
    expect(parseHotkey('')).toBeNull();
    expect(parseHotkey('Alt+')).toBeNull();
    expect(parseHotkey('Alt+Shift')).toBeNull();
  });
});

describe('matchesHotkey', () => {
  const hotkey = parseHotkey('Alt+U');
  if (!hotkey) throw new Error('fixture');

  it('matches by code regardless of the produced character', () => {
    expect(matchesHotkey(keyEvent({ code: 'KeyU', key: 'г', altKey: true }), hotkey)).toBe(true);
  });

  it('requires exactly the same modifiers', () => {
    expect(matchesHotkey(keyEvent({ code: 'KeyU' }), hotkey)).toBe(false);
    expect(matchesHotkey(keyEvent({ code: 'KeyU', altKey: true, shiftKey: true }), hotkey)).toBe(
      false,
    );
    expect(matchesHotkey(keyEvent({ code: 'KeyI', altKey: true }), hotkey)).toBe(false);
  });
});

describe('formatHotkey', () => {
  it('prints a readable form', () => {
    expect(formatHotkey('alt+u')).toBe('Alt+U');
    expect(formatHotkey('ctrl+shift+k')).toBe('Ctrl+Shift+K');
    expect(formatHotkey('Alt+Slash')).toBe('Alt+Slash');
    expect(formatHotkey('Meta+5')).toBe('Meta+5');
  });

  it('returns the input when it cannot be parsed', () => {
    expect(formatHotkey('???')).toBe('???');
  });
});

describe('isTextEntry', () => {
  it('is true for text fields and contenteditable, false for buttons', () => {
    const input = document.createElement('input');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    const textarea = document.createElement('textarea');
    const select = document.createElement('select');
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    const button = document.createElement('button');
    expect(isTextEntry(input)).toBe(true);
    expect(isTextEntry(textarea)).toBe(true);
    expect(isTextEntry(select)).toBe(true);
    expect(isTextEntry(editable)).toBe(true);
    expect(isTextEntry(checkbox)).toBe(false);
    expect(isTextEntry(button)).toBe(false);
    expect(isTextEntry(null)).toBe(false);
    expect(isTextEntry(document.createTextNode('x'))).toBe(false);
  });
});
