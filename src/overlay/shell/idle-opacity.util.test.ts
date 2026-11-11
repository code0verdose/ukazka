import { describe, expect, it } from 'vitest';
import { parseIdleOpacity } from './idle-opacity.util';
import { DEFAULT_IDLE_OPACITY } from './shell.constant';

describe('parseIdleOpacity', () => {
  it.each([
    ['0.5', 0.5],
    ['0.8', 0.8],
    [' 0.7 ', 0.7],
    ['1', 1],
    ['0.2', 0.2],
    [0.35, 0.35],
  ])('accepts %s', (raw, expected) => {
    expect(parseIdleOpacity(raw)).toBe(expected);
  });

  it.each([
    undefined,
    '',
    '   ',
    'abc',
    'NaN',
    'Infinity',
    '0.19',
    '0',
    '-1',
    '1.01',
    '50%',
    Number.NaN,
    5,
  ])('falls back to the default for %s', (raw) => {
    expect(parseIdleOpacity(raw)).toBe(DEFAULT_IDLE_OPACITY);
  });

  it('has 0.5 as the default', () => {
    expect(DEFAULT_IDLE_OPACITY).toBe(0.5);
  });
});
