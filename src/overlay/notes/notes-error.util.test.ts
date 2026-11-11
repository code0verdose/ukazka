import { describe, expect, it } from 'vitest';
import { NotesTransportError } from '../transport';
import { NOTES_STRINGS } from './notes.strings.constant';
import { describeError, isNetworkError } from './notes-error.util';

describe('describeError', () => {
  it('explains a known code in Russian', () => {
    const error = new NotesTransportError('invalid_transition', 'Note #1 is "done"', 409);
    expect(describeError(error)).toBe(NOTES_STRINGS.errors.invalid_transition);
  });

  it('explains a lost connection', () => {
    const error = new NotesTransportError('network', 'boom');
    expect(describeError(error)).toBe(NOTES_STRINGS.errors.network);
    expect(isNetworkError(error)).toBe(true);
  });

  it('falls back to a generic sentence for anything else', () => {
    expect(describeError(new Error('x'))).toBe(NOTES_STRINGS.errors.generic);
    expect(isNetworkError(new Error('x'))).toBe(false);
  });
});
