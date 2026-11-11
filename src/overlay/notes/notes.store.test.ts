// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Note } from '../../shared';
import { NotesTransportError } from '../transport';
import { createNotesStore, type NotesStore } from './notes.store';
import { addressSettled, fakeTransport, makeNote, tick } from './notes.test-helpers';

let current: NotesStore | null = null;

function start(transport = fakeTransport()): NotesStore {
  current = createNotesStore(transport);
  return current;
}

beforeEach(() => {
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost:5180/a',
  );
});

afterEach(() => {
  current?.destroy();
  current = null;
});

describe('loading', () => {
  it('starts in the loading phase and shows the list when it arrives', async () => {
    const transport = fakeTransport([makeNote(2), makeNote(1)]);
    const notes = start(transport);
    expect(notes.store.get().phase).toBe('loading');
    await tick();
    expect(notes.store.get().phase).toBe('ready');
    expect(notes.store.get().notes.map((n) => n.id)).toEqual([1, 2]);
    expect(notes.store.get().online).toBe(true);
  });

  it('reports a failed first load and recovers on retry', async () => {
    const transport = fakeTransport([makeNote(1)]);
    transport.impl.list = async () => {
      throw new NotesTransportError('network', 'down');
    };
    const notes = start(transport);
    await tick();
    expect(notes.store.get().phase).toBe('error');
    expect(notes.store.get().online).toBe(false);

    transport.impl.list = async () => [makeNote(1)];
    await notes.reload();
    expect(notes.store.get().phase).toBe('ready');
    expect(notes.store.get().online).toBe(true);
  });

  it('keeps the shown notes when a later reload fails', async () => {
    const transport = fakeTransport([makeNote(1)]);
    const notes = start(transport);
    await tick();
    transport.impl.list = async () => {
      throw new NotesTransportError('network', 'down');
    };
    await notes.reload();
    expect(notes.store.get().phase).toBe('ready');
    expect(notes.store.get().notes).toHaveLength(1);
    expect(notes.store.get().online).toBe(false);
  });

  it('reloads when the tab becomes visible again', async () => {
    const transport = fakeTransport([makeNote(1)]);
    const notes = start(transport);
    await tick();
    transport.impl.list = async () => [makeNote(1), makeNote(2)];
    document.dispatchEvent(new Event('visibilitychange'));
    await tick();
    expect(notes.store.get().notes).toHaveLength(2);
  });
});

describe('live events', () => {
  it('inserts, updates and removes notes', async () => {
    const transport = fakeTransport([makeNote(1)]);
    const notes = start(transport);
    await tick();

    transport.emit({ type: 'upsert', note: makeNote(2) });
    expect(notes.store.get().notes.map((n) => n.id)).toEqual([1, 2]);

    transport.emit({ type: 'upsert', note: makeNote(1, 'review') });
    expect(notes.store.get().notes[0]?.status).toBe('review');

    transport.emit({ type: 'remove', id: 1 });
    expect(notes.store.get().notes.map((n) => n.id)).toEqual([2]);
  });

  it('does not let an older snapshot overwrite a newer note', async () => {
    const transport = fakeTransport([]);
    const notes = start(transport);
    await tick();
    const newer = makeNote(1, 'review', '/a', { updatedAt: '2026-11-11T11:00:00.000Z' });
    transport.emit({ type: 'upsert', note: newer });
    notes.apply(makeNote(1, 'open'));
    expect(notes.store.get().notes[0]?.status).toBe('review');
  });

  it('keeps a note that arrived while the list was loading and drops one removed meanwhile', async () => {
    const transport = fakeTransport();
    let release: (value: Note[]) => void = () => {};
    transport.impl.list = () => new Promise((resolve) => (release = resolve));
    const notes = start(transport);
    transport.emit({ type: 'upsert', note: makeNote(5) });
    transport.emit({ type: 'remove', id: 2 });
    release([makeNote(2), makeNote(3)]);
    await tick();
    expect(notes.store.get().notes.map((n) => n.id)).toEqual([3, 5]);
  });

  it('stops listening after destroy', async () => {
    const transport = fakeTransport();
    const notes = start(transport);
    expect(transport.listeners).toBe(1);
    notes.destroy();
    expect(transport.listeners).toBe(0);
    current = null;
  });
});

describe('page', () => {
  it('follows the address of the page without a reload', async () => {
    const notes = start();
    await tick();
    expect(notes.store.get().path).toBe('/a');
    history.pushState({}, '', '/b');
    await addressSettled();
    expect(notes.store.get().path).toBe('/b');
    history.replaceState({}, '', '/c');
    await addressSettled();
    expect(notes.store.get().path).toBe('/c');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(notes.store.get().path).toBe(location.pathname);
  });
});
