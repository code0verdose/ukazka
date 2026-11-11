// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { Note } from '../../shared';
import { createNoteRow } from './note-row.view';
import { makeNote } from './notes.test-helpers';

const row = (note: Note, onThisPage: boolean, showAnswer = false) =>
  createNoteRow(note, { onThisPage, missing: false, onOpen: () => {} }, showAnswer);

describe('page path in a list row', () => {
  it('is not shown for a note of the current page', () => {
    expect(row(makeNote(1, 'open', '/'), true).querySelector('.row-page')).toBeNull();
  });

  it('is shown for a note of another page', () => {
    const element = row(makeNote(2, 'open', '/pricing'), false).querySelector('.row-page');
    expect(element?.textContent).toBe('/pricing');
  });
});

describe('changed files in the answer', () => {
  const FILE = 'examples/vite-react/src/components/sections/hero.component.tsx';
  const note = makeNote(3, 'done', '/', {
    thread: [
      { author: 'user', kind: 'comment', text: 'tight', at: '2026-11-11T10:00:00.000Z' },
      {
        author: 'agent',
        agent: 'claude',
        kind: 'resolution',
        text: 'Done',
        files: [FILE, 'a.css'],
        at: '2026-11-11T10:30:00.000Z',
      },
    ],
  });

  it('shows the end of the path with the file name and the full path in the title', () => {
    const items = Array.from(row(note, true, true).querySelectorAll<HTMLElement>('.row-files li'));
    expect(items[0]?.textContent).toBe('…/sections/hero.component.tsx');
    expect(items[0]?.title).toBe(FILE);
    expect(items[1]?.textContent).toBe('a.css');
  });
});
