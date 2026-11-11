import { describe, expect, it } from 'vitest';
import { InvalidTransitionError, NoteValidationError } from './note.errors';
import type { CreateNoteInput, Note, NoteActionType, NoteStatus } from './note.types';
import { applyAction, createNote, nextStatus } from './note-transition.util';
import { LIMITS } from './protocol.constant';

const AT = '2026-11-11T10:00:00.000Z';
const LATER = '2026-11-11T10:05:00.000Z';

const input: CreateNoteInput = {
  text: '  Too much space above the card  ',
  page: { url: 'http://localhost:5180/pricing', path: '/pricing' },
  viewport: { width: 1440, height: 900, dpr: 2 },
  anchor: {
    selector: 'main > section.plans > div:nth-of-type(2)',
    path: ['main', 'section.plans', 'div.card'],
    tag: 'div',
    rect: { x: 0, y: 0, width: 320, height: 412 },
  },
};

function noteIn(status: NoteStatus): Note {
  return { ...createNote(1, input, { at: AT }), status };
}

const ALL_STATUSES: NoteStatus[] = [
  'open',
  'in_progress',
  'question',
  'review',
  'done',
  'dismissed',
];

/** Expected status after each action; a missing entry means the action is forbidden. */
const EXPECTED: Record<NoteActionType, Partial<Record<NoteStatus, NoteStatus>>> = {
  start: { open: 'in_progress', question: 'in_progress' },
  resolve: { open: 'review', in_progress: 'review', question: 'review' },
  ask: { open: 'question', in_progress: 'question' },
  reply: { open: 'open', in_progress: 'in_progress', question: 'open' },
  edit: { open: 'open' },
  accept: { review: 'done' },
  reopen: { review: 'open', done: 'open', dismissed: 'open' },
  dismiss: {
    open: 'dismissed',
    in_progress: 'dismissed',
    question: 'dismissed',
    review: 'dismissed',
  },
};

describe('nextStatus', () => {
  for (const action of Object.keys(EXPECTED) as NoteActionType[]) {
    for (const from of ALL_STATUSES) {
      const expected = EXPECTED[action][from] ?? null;
      it(`${action} from ${from} -> ${expected ?? 'forbidden'}`, () => {
        expect(nextStatus(from, action)).toBe(expected);
      });
    }
  }
});

describe('createNote', () => {
  it('creates an open note with the trimmed comment as the first message', () => {
    const note = createNote(7, input, { at: AT });

    expect(note).toMatchObject({ id: 7, status: 'open', createdAt: AT, updatedAt: AT });
    expect(note.thread).toEqual([
      { author: 'user', kind: 'comment', text: 'Too much space above the card', at: AT },
    ]);
  });

  it('keeps saved attachments on the comment', () => {
    const attachments = [{ file: '7-1.png', mime: 'image/png' as const, bytes: 10 }];

    expect(createNote(7, input, { at: AT, attachments }).thread[0]?.attachments).toEqual(
      attachments,
    );
  });

  it('rejects an empty comment', () => {
    expect(() => createNote(1, { ...input, text: '   ' }, { at: AT })).toThrow(NoteValidationError);
  });

  it('rejects a comment over the limit', () => {
    const text = 'x'.repeat(LIMITS.textChars + 1);

    expect(() => createNote(1, { ...input, text }, { at: AT })).toThrow(NoteValidationError);
  });
});

describe('applyAction', () => {
  it('does not mutate the input note', () => {
    const note = noteIn('open');
    const snapshot = structuredClone(note);

    applyAction(note, { type: 'resolve', text: 'Reduced padding' }, { at: LATER });

    expect(note).toEqual(snapshot);
  });

  it('throws on a forbidden transition and names the note, status and action', () => {
    expect(() => applyAction(noteIn('done'), { type: 'accept' }, { at: LATER })).toThrow(
      InvalidTransitionError,
    );
    expect(() => applyAction(noteIn('done'), { type: 'accept' }, { at: LATER })).toThrow(
      /#1.*done.*accept/,
    );
  });

  it('start changes only the status and the update time', () => {
    const next = applyAction(noteIn('open'), { type: 'start' }, { at: LATER, agent: 'claude' });

    expect(next.status).toBe('in_progress');
    expect(next.updatedAt).toBe(LATER);
    expect(next.thread).toHaveLength(1);
  });

  it('resolve adds a signed resolution with the changed files', () => {
    const next = applyAction(
      noteIn('in_progress'),
      { type: 'resolve', text: ' Reduced padding ', files: ['src/card.tsx'] },
      { at: LATER, agent: 'claude' },
    );

    expect(next.status).toBe('review');
    expect(next.thread.at(-1)).toEqual({
      author: 'agent',
      agent: 'claude',
      kind: 'resolution',
      text: 'Reduced padding',
      files: ['src/card.tsx'],
      at: LATER,
    });
  });

  it('resolve without files and without an agent name falls back to "agent"', () => {
    const next = applyAction(noteIn('open'), { type: 'resolve', text: 'Done' }, { at: LATER });

    expect(next.thread.at(-1)).toEqual({
      author: 'agent',
      agent: 'agent',
      kind: 'resolution',
      text: 'Done',
      at: LATER,
    });
  });

  it('ask adds a question', () => {
    const next = applyAction(
      noteIn('in_progress'),
      { type: 'ask', text: 'Which card?' },
      { at: LATER, agent: 'codex' },
    );

    expect(next.status).toBe('question');
    expect(next.thread.at(-1)).toMatchObject({ author: 'agent', agent: 'codex', kind: 'question' });
  });

  it('reply to a question returns the note to the queue', () => {
    const next = applyAction(
      noteIn('question'),
      { type: 'reply', text: 'The left one' },
      { at: LATER },
    );

    expect(next.status).toBe('open');
    expect(next.thread.at(-1)).toMatchObject({
      author: 'user',
      kind: 'reply',
      text: 'The left one',
    });
  });

  it('reopen requires a text and carries attachments', () => {
    const attachments = [{ file: '1-2.png', mime: 'image/png' as const, bytes: 10 }];

    expect(() =>
      applyAction(noteIn('review'), { type: 'reopen', text: ' ' }, { at: LATER }),
    ).toThrow(NoteValidationError);

    const next = applyAction(
      noteIn('review'),
      { type: 'reopen', text: 'Still too big' },
      { at: LATER, attachments },
    );

    expect(next.status).toBe('open');
    expect(next.thread.at(-1)).toMatchObject({ kind: 'reopen', attachments });
  });

  it('edit replaces the text of the first message and keeps its time', () => {
    const next = applyAction(noteIn('open'), { type: 'edit', text: 'New text' }, { at: LATER });

    expect(next.thread).toHaveLength(1);
    expect(next.thread[0]).toMatchObject({ kind: 'comment', text: 'New text', at: AT });
    expect(next.updatedAt).toBe(LATER);
  });

  it('edit fails when the first message is not a comment', () => {
    const broken: Note = { ...noteIn('open'), thread: [] };

    expect(() => applyAction(broken, { type: 'edit', text: 'x' }, { at: LATER })).toThrow(
      NoteValidationError,
    );
  });

  it('accept and dismiss leave a marker message without text', () => {
    const accepted = applyAction(noteIn('review'), { type: 'accept' }, { at: LATER });
    const dismissed = applyAction(noteIn('open'), { type: 'dismiss' }, { at: LATER });

    expect(accepted.status).toBe('done');
    expect(accepted.thread.at(-1)).toEqual({ author: 'user', kind: 'accept', text: '', at: LATER });
    expect(dismissed.status).toBe('dismissed');
    expect(dismissed.thread.at(-1)).toMatchObject({ kind: 'dismiss', text: '' });
  });

  it('rejects a message over the limit', () => {
    const text = 'x'.repeat(LIMITS.textChars + 1);

    expect(() => applyAction(noteIn('open'), { type: 'ask', text }, { at: LATER })).toThrow(
      NoteValidationError,
    );
  });
});
