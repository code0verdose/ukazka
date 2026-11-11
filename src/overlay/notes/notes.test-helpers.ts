import { vi } from 'vitest';
import type { Note, NoteEvent, NoteStatus } from '../../shared';
import { setupInspect } from '../inspect';
import { attachKeyboard } from '../shell/keyboard.controller';
import { createStore } from '../shell/overlay.store';
import { createOverlayContext } from '../shell/overlay-context.service';
import type { OverlayMode } from '../shell/overlay-context.types';
import type { NotesTransport } from '../transport';
import { setupNotes } from './index';
import { LOCATION_POLL_MS } from './location-watch.util';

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

/** Lets promises and the file reader of the test DOM finish. */
/** Waits until the address watcher (a poll where there is no Navigation API) has looked again. */
export const addressSettled = () =>
  new Promise<void>((resolve) => setTimeout(resolve, LOCATION_POLL_MS + 40));

export const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 15));

/**
 * Waits until the assertion stops throwing. For work that finishes on its own schedule,
 * such as reading a pasted file: a fixed pause is too short on a busy machine.
 */
export const eventually = (assertion: () => void) =>
  vi.waitFor(assertion, { timeout: 2000, interval: 5 });

/** The overlay with the inspector and the notes module, wired the way `boot` wires them. */
export function mountNotes(transport: NotesTransport = fakeTransport()) {
  const bundle = createOverlayContext({ transport });
  attachKeyboard(bundle);
  setupInspect(bundle.ctx);
  setupNotes(bundle.ctx);
  bundle.ctx.store.set({ mode: 'inspect' });
  return bundle;
}

export function press(code: string, target: EventTarget = window, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', {
    code,
    key: code === 'Escape' ? 'Escape' : code,
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

/** A mode source the test switches by hand. */
export function modeSource(mode: OverlayMode = 'inspect') {
  return createStore<{ mode: OverlayMode }>({ mode });
}

/** Makes `document.visibilityState` report what the test wants and tells the page about it. */
export function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}
