// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyAction, type Note, type UserAction } from '../../shared';
import { frame, setRect } from '../inspect/inspect.test-helpers';
import { NotesTransportError } from '../transport';
import { NOTES_STRINGS } from './notes.strings.constant';
import { NOTES_CSS } from './notes.styles';
import {
  eventually,
  type FakeTransport,
  fakeTransport,
  makeNote,
  mountNotes,
  press,
  tick,
} from './notes.test-helpers';

let bundle: ReturnType<typeof mountNotes>;
let transport: FakeTransport;
let calls: Array<{ id: number; action: UserAction }>;
let notesNow: Map<number, Note>;

const root = () => bundle.ctx.root;
const dialog = () => root().querySelector<HTMLElement>('[role=dialog]');
const buttonTexts = () =>
  Array.from(root().querySelectorAll('.win-actions button')).map((b) => b.textContent);
const action = (name: string) =>
  root().querySelector<HTMLButtonElement>(
    `.win-actions [data-action=${name}]`,
  ) as HTMLButtonElement;
const field = () =>
  root().querySelector<HTMLTextAreaElement>('.win textarea') as HTMLTextAreaElement;
const state = () => bundle.ctx.store.get();

function type(text: string): void {
  field().value = text;
  field().dispatchEvent(new Event('input', { bubbles: true }));
}

const AT = '2026-11-11T12:00:00.000Z';

async function start(notes: Note[]) {
  notesNow = new Map(notes.map((n) => [n.id, n]));
  calls = [];
  transport = fakeTransport(notes);
  transport.impl.act = async (id, a) => {
    calls.push({ id, action: a });
    const current = notesNow.get(id) as Note;
    const next = applyAction(current, a, { at: AT });
    notesNow.set(id, next);
    return next;
  };
  bundle = mountNotes(transport);
  await tick();
  await frame();
}

const pin = (id: number) =>
  Array.from(root().querySelectorAll<HTMLButtonElement>('.pin')).find((p) =>
    p.getAttribute('aria-label')?.startsWith(`Замечание ${id}:`),
  );

function withThread(note: Note): Note {
  return {
    ...note,
    thread: [
      ...note.thread,
      {
        author: 'agent',
        agent: 'claude',
        kind: 'resolution',
        text: 'Reduced padding',
        files: ['src/card.tsx'],
        at: '2026-11-11T10:30:00.000Z',
      },
    ],
  };
}

beforeEach(() => {
  document.body.innerHTML = '<div id="target-1"></div><div id="target-2"></div>';
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(
    'http://localhost:5180/',
  );
  setRect(document.getElementById('target-1') as Element, {
    x: 100,
    y: 100,
    width: 100,
    height: 40,
  });
  setRect(document.getElementById('target-2') as Element, {
    x: 300,
    y: 200,
    width: 100,
    height: 40,
  });
});

afterEach(() => {
  bundle?.destroy();
});

describe('content', () => {
  it('lists the messages in order with author, kind, time, text, pictures and files', async () => {
    const note = withThread(
      makeNote(1, 'review', '/', {
        thread: [
          {
            author: 'user',
            kind: 'comment',
            text: '<img src=x onerror=alert(1)> too tight',
            at: '2026-11-11T10:00:00.000Z',
            attachments: [{ file: '1-1.png', mime: 'image/png', bytes: 4 }],
          },
        ],
      }),
    );
    await start([note]);
    pin(1)?.click();

    const items = root().querySelectorAll('.thread > li');
    expect(items).toHaveLength(2);
    expect(items[0]?.querySelector('.msg-author')?.textContent).toBe(NOTES_STRINGS.authorUser);
    expect(items[0]?.querySelector('.msg-text')?.textContent).toBe(
      '<img src=x onerror=alert(1)> too tight',
    );
    expect(items[0]?.querySelectorAll('.msg-text img')).toHaveLength(0);
    expect(items[0]?.querySelector('.msg-images img')?.getAttribute('src')).toBe('/att/1-1.png');
    expect(items[0]?.querySelector('.msg-images img')?.getAttribute('crossorigin')).toBe(
      'anonymous',
    );
    expect(items[0]?.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-11-11T10:00:00.000Z',
    );
    expect(items[1]?.querySelector('.msg-author')?.textContent).toBe('claude');
    expect(items[1]?.querySelector('.msg-kind')?.textContent).toBe(
      NOTES_STRINGS.kindLabel.resolution,
    );
    expect(items[1]?.querySelector('.msg-files li')?.textContent).toBe('src/card.tsx');
    expect(root().querySelector('.thread')?.getAttribute('aria-label')).toBe(
      NOTES_STRINGS.messages,
    );
  });

  it('shows the anchor chip and the status with a word', async () => {
    await start([makeNote(1, 'review')]);
    pin(1)?.click();
    expect(root().querySelector('.win-chip')?.textContent).toContain('div#target-1');
    expect(root().querySelector('.win-status .st-label')?.textContent).toBe(
      NOTES_STRINGS.status.review,
    );
  });
});

describe('actions by status', () => {
  const cases: Array<[Note['status'], string[]]> = [
    ['open', ['Изменить', 'Удалить']],
    ['in_progress', ['Удалить']],
    ['question', ['Ответить', 'Удалить']],
    ['review', ['Принять', 'Вернуть']],
  ];
  it.each(cases)('%s offers %j', async (status, expected) => {
    await start([makeNote(1, status)]);
    pin(1)?.click();
    expect(buttonTexts()).toEqual(expected);
  });
});

describe('accepting and returning', () => {
  it('Accept moves the note to history: the pin goes, the window closes', async () => {
    await start([makeNote(1, 'review')]);
    pin(1)?.click();
    action('accept').click();
    await tick();
    expect(calls).toEqual([{ id: 1, action: { type: 'accept' } }]);
    expect(dialog()).toBeNull();
    expect(pin(1)).toBeUndefined();
    expect(bundle.badge.get().count).toBe(0);
  });

  it('Return needs a clarification, then sends it and keeps the whole conversation', async () => {
    await start([withThread(makeNote(1, 'review'))]);
    pin(1)?.click();
    action('reopen').click();
    expect(root().activeElement).toBe(field());

    field().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await tick();
    expect(calls).toHaveLength(0);
    expect(root().querySelector('.cmp .cmp-msg')?.textContent).toBe(NOTES_STRINGS.textRequired);

    type('Still too big');
    field().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await tick();
    expect(calls).toEqual([{ id: 1, action: { type: 'reopen', text: 'Still too big' } }]);
    expect(pin(1)?.dataset.status).toBe('open');
    expect(dialog()).not.toBeNull();
    const texts = Array.from(root().querySelectorAll('.thread .msg-text')).map(
      (p) => p.textContent,
    );
    expect(texts).toEqual(['note 1', 'Reduced padding', 'Still too big']);
    expect(root().querySelector('textarea')).toBeNull();
    expect(buttonTexts()).toEqual(['Изменить', 'Удалить']);
  });

  it('shows the reason when the server refuses the transition', async () => {
    await start([makeNote(1, 'review')]);
    transport.impl.act = async () => {
      throw new NotesTransportError('invalid_transition', 'Note #1 is "done"', 409);
    };
    pin(1)?.click();
    action('accept').click();
    await tick();
    expect(dialog()).not.toBeNull();
    expect(root().querySelector('.win > .win-card > .cmp-msg')?.textContent).toBe(
      NOTES_STRINGS.errors.invalid_transition,
    );
    expect(action('accept').disabled).toBe(false);
  });

  it('answering a question returns the note to the queue', async () => {
    await start([makeNote(1, 'question')]);
    pin(1)?.click();
    action('reply').click();
    type('The left one');
    field().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await tick();
    expect(calls).toEqual([{ id: 1, action: { type: 'reply', text: 'The left one' } }]);
    expect(pin(1)?.dataset.status).toBe('open');
    expect(root().querySelectorAll('.thread > li')).toHaveLength(2);
  });

  it('edit starts from the current text', async () => {
    await start([makeNote(1, 'open')]);
    pin(1)?.click();
    action('edit').click();
    expect(field().value).toBe('note 1');
    type('new words');
    field().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await tick();
    expect(calls).toEqual([{ id: 1, action: { type: 'edit', text: 'new words' } }]);
    expect(root().querySelector('.thread .msg-text')?.textContent).toBe('new words');
  });

  it('Delete cancels the note and closes the window', async () => {
    await start([makeNote(1, 'open')]);
    pin(1)?.click();
    action('dismiss').click();
    await tick();
    expect(calls).toEqual([{ id: 1, action: { type: 'dismiss' } }]);
    expect(dialog()).toBeNull();
    expect(pin(1)).toBeUndefined();
  });

  it('does not lose the typed answer when the agent updates the note meanwhile', async () => {
    await start([makeNote(1, 'review')]);
    pin(1)?.click();
    action('reopen').click();
    type('typed so far');
    transport.emit({
      type: 'upsert',
      note: makeNote(1, 'review', '/', { updatedAt: '2026-11-11T11:00:00.000Z' }),
    });
    expect(field().value).toBe('typed so far');
  });

  it('closes when the note is removed', async () => {
    await start([makeNote(1, 'open')]);
    pin(1)?.click();
    transport.emit({ type: 'remove', id: 1 });
    expect(dialog()).toBeNull();
  });

  it('a pasted picture goes with the clarification', async () => {
    await start([makeNote(1, 'review')]);
    pin(1)?.click();
    action('reopen').click();
    type('see');
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    const file = new File([new Uint8Array(4)], 'a.png', { type: 'image/png' });
    Object.defineProperty(paste, 'clipboardData', {
      value: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }] },
    });
    field().dispatchEvent(paste);
    await eventually(() => expect(root().querySelectorAll('.cmp-tray li')).toHaveLength(1));
  });
});

describe('Esc and focus', () => {
  it('closes the conversation first and leaves the selection alone', async () => {
    await start([makeNote(1, 'review')]);
    const element = document.getElementById('target-2') as Element;
    bundle.ctx.store.set({ selected: element });
    pin(1)?.click();
    const first = root().querySelector<HTMLElement>('.win-actions button') as HTMLElement;
    first.focus();
    press('Escape', first);
    expect(dialog()).toBeNull();
    expect(state().selected).toBe(element);
    press('Escape');
    expect(state().selected).toBeNull();
  });

  it('Esc in the answer field closes only the field', async () => {
    await start([makeNote(1, 'review')]);
    pin(1)?.click();
    action('reopen').click();
    press('Escape', field());
    expect(dialog()).not.toBeNull();
    expect(root().querySelector('.win textarea')).toBeNull();
    expect(root().activeElement).toBe(action('reopen'));
  });

  it('gives focus back to the pin when closed', async () => {
    await start([makeNote(1, 'review')]);
    const opener = pin(1) as HTMLButtonElement;
    opener.focus();
    opener.click();
    root().querySelector<HTMLButtonElement>('.win-close')?.click();
    expect(root().activeElement).toBe(opener);
  });

  it('opens with focus inside the dialog', async () => {
    await start([makeNote(1, 'review')]);
    pin(1)?.click();
    expect(dialog()?.contains(root().activeElement)).toBe(true);
  });
});

describe('long conversation', () => {
  const LONG_FILE = 'examples/vite-react/src/components/sections/hero.component.tsx';

  it('scrolls only the message list: header, status and buttons stay outside of it', async () => {
    const long = withThread(makeNote(1, 'review'));
    long.thread = [
      ...long.thread,
      ...Array.from({ length: 30 }, (_, i) => ({
        author: 'agent' as const,
        agent: 'claude',
        kind: 'comment' as const,
        text: `line ${i}`,
        at: '2026-11-11T10:30:00.000Z',
      })),
    ];
    await start([long]);
    pin(1)?.click();
    const body = root().querySelector('.win-body') as HTMLElement;
    expect(body.querySelectorAll('.msg').length).toBeGreaterThan(30);
    for (const part of ['.win-head', '.win-status', '.win-actions']) {
      const element = root().querySelector(part) as HTMLElement;
      expect(element).not.toBeNull();
      expect(body.contains(element)).toBe(false);
    }
  });

  it('limits the window to the free area: the window minus the bottom strip and the margins', () => {
    expect(NOTES_CSS).toMatch(
      /\.win \{[^}]*max-height: calc\(100vh - var\(--uk-inset-bottom, 0px\) - 16px\)/,
    );
    expect(NOTES_CSS).toMatch(/\.win-body \{[^}]*overflow: auto/);
  });

  it('shows changed files by the end of the path, the full path in the title', async () => {
    const note = withThread(makeNote(1, 'review'));
    note.thread = note.thread.map((m) => (m.author === 'agent' ? { ...m, files: [LONG_FILE] } : m));
    await start([note]);
    pin(1)?.click();
    const item = root().querySelector<HTMLElement>('.msg-files li');
    expect(item?.textContent).toBe('…/sections/hero.component.tsx');
    expect(item?.title).toBe(LONG_FILE);
  });
});
