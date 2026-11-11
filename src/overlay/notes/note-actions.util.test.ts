import { describe, expect, it } from 'vitest';
import type { NoteStatus } from '../../shared';
import { availableActions } from './note-actions.util';

describe('availableActions', () => {
  const cases: Array<[NoteStatus, string[]]> = [
    ['open', ['edit', 'dismiss']],
    ['in_progress', ['dismiss']],
    ['question', ['reply', 'dismiss']],
    ['review', ['accept', 'reopen']],
    ['done', ['reopen']],
    ['dismissed', ['reopen']],
  ];

  it.each(cases)('offers the right actions for %s', (status, expected) => {
    expect(availableActions(status)).toEqual(expected);
  });
});
