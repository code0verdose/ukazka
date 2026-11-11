import type { Note, NoteEvent, NoteStatus } from '../../shared';
import type { NotesTransport } from '../transport';

export function makeNote(
  id: number,
  status: NoteStatus = 'open',
  path = '/',
  overrides: Partial<Note> = {},
): Note {
  const at = '2026-11-11T10:00:00.000Z';
  return {
    id,
    status,
    page: { url: `http://localhost:5180${path}`, path },
    viewport: { width: 1000, height: 800, dpr: 1 },
    anchor: {
      selector: `#target-${id}`,
      path: ['body', `div#target-${id}`],
      tag: 'div',
      id: `target-${id}`,
      rect: { x: 0, y: 0, width: 100, height: 40 },
    },
    thread: [{ author: 'user', kind: 'comment', text: `note ${id}`, at }],
    createdAt: at,
    updatedAt: at,
    ...overrides,
  };
}

export interface FakeTransport extends NotesTransport {
  emit(event: NoteEvent): void;
  listeners: number;
  /** Replace to control the answer of each call. */
  impl: {
    list: () => Promise<Note[]>;
    create: NotesTransport['create'];
    act: NotesTransport['act'];
  };
}

/** A transport double: the test decides what each call returns and pushes live events by hand. */
export function fakeTransport(initial: Note[] = [], attachments = true): FakeTransport {
  const listeners = new Set<(event: NoteEvent) => void>();
  const fake: FakeTransport = {
    kind: 'http',
    capabilities: { live: true, attachments, screenshot: false },
    impl: {
      list: async () => initial,
      create: async () => {
        throw new Error('create not stubbed');
      },
      act: async () => {
        throw new Error('act not stubbed');
      },
    },
    list: () => fake.impl.list(),
    create: (input) => fake.impl.create(input),
    act: (id, action) => fake.impl.act(id, action),
    subscribe(listener) {
      listeners.add(listener);
      fake.listeners = listeners.size;
      return () => {
        listeners.delete(listener);
        fake.listeners = listeners.size;
      };
    },
    attachmentUrl: (file) => `/att/${file}`,
    emit: (event) => {
      for (const listener of [...listeners]) listener(event);
    },
    listeners: 0,
  };
  return fake;
}

export const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
