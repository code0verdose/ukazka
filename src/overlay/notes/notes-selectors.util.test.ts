import { describe, expect, it } from 'vitest';
import type { Note, NoteStatus } from '../../shared';
import { activeNotes, badgeOf, historyNotes, pageNotes } from './notes-selectors.util';

function note(
  id: number,
  status: NoteStatus,
  path = '/',
  updatedAt = '2026-11-11T10:00:00.000Z',
): Note {
  return {
    id,
    status,
    page: { url: `http://localhost:5180${path}`, path },
    viewport: { width: 1000, height: 800, dpr: 1 },
    anchor: {
      selector: 'div',
      path: ['div'],
      tag: 'div',
      rect: { x: 0, y: 0, width: 1, height: 1 },
    },
    thread: [{ author: 'user', kind: 'comment', text: `note ${id}`, at: updatedAt }],
    createdAt: updatedAt,
    updatedAt,
  };
}

const all = [
  note(3, 'review', '/a'),
  note(1, 'open', '/a'),
  note(2, 'in_progress', '/b'),
  note(4, 'done', '/a', '2026-11-11T10:05:00.000Z'),
  note(5, 'dismissed', '/a', '2026-11-11T10:09:00.000Z'),
  note(6, 'question', '/a'),
];

describe('selectors', () => {
  it('active notes keep the order of their numbers', () => {
    expect(activeNotes(all).map((n) => n.id)).toEqual([1, 2, 3, 6]);
  });

  it('history is newest first', () => {
    expect(historyNotes(all).map((n) => n.id)).toEqual([5, 4]);
  });

  it('history breaks ties by the higher number', () => {
    const tied = [note(7, 'done'), note(8, 'dismissed')];
    expect(historyNotes(tied).map((n) => n.id)).toEqual([8, 7]);
  });

  it('page notes are the active notes of that path', () => {
    expect(pageNotes(all, '/a').map((n) => n.id)).toEqual([1, 3, 6]);
    expect(pageNotes(all, '/missing')).toEqual([]);
  });

  it('badge counts this page and lights the dot for review anywhere', () => {
    expect(badgeOf(all, '/a')).toEqual({ count: 3, review: true });
    expect(badgeOf(all, '/b')).toEqual({ count: 1, review: true });
    expect(badgeOf([note(1, 'open', '/a')], '/a')).toEqual({ count: 1, review: false });
    expect(badgeOf([], '/a')).toEqual({ count: 0, review: false });
  });
});
