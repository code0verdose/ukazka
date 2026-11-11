import { describe, expect, it } from 'vitest';
import { formatTime } from './format-time.util';

describe('formatTime', () => {
  it('writes day, month and time in Russian', () => {
    const text = formatTime('2026-11-11T10:05:00.000Z');
    expect(text).toMatch(/11/);
    expect(text).toMatch(/нояб/);
    expect(text).toMatch(/\d{2}:\d{2}/);
  });

  it('returns nothing for a broken timestamp', () => {
    expect(formatTime('not a date')).toBe('');
  });
});
