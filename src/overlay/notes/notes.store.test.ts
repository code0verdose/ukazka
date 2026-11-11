// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Note } from '../../shared';
import { NotesTransportError } from '../transport';
import { createNotesStore, type NotesStore } from './notes.store';
import {
  addressSettled,
  fakeTransport,
  makeNote,
  modeSource,
  setVisibility,
  tick,
} from './notes.test-helpers';

let current: NotesStore | null = null;

function start(transport = fakeTransport()): NotesStore {
  current = createNotesStore(transport, modeSource());
  return current;
}

beforeEach(() => {
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost:5180/a',
  );
});

afterEach(() => {
  setVisibility('visible');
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

describe('live subscription follows the mode and the tab', () => {
  function startWith(mode: 'off' | 'inspect' | 'paused', transport = fakeTransport([makeNote(1)])) {
    const source = modeSource(mode);
    current = createNotesStore(transport, source);
    return { notes: current, transport, source };
  }

  it('does not subscribe while the mode is off, yet loads the list once', async () => {
    const calls: number[] = [];
    const transport = fakeTransport([makeNote(1)]);
    const list = transport.impl.list;
    transport.impl.list = () => {
      calls.push(1);
      return list();
    };
    const { notes } = startWith('off', transport);
    await tick();
    expect(transport.listeners).toBe(0);
    expect(calls).toHaveLength(1);
    expect(notes.store.get().notes).toHaveLength(1);
  });

  it('subscribes when the mode turns on and unsubscribes when it turns off', async () => {
    const { transport, source } = startWith('off');
    await tick();
    source.set({ mode: 'inspect' });
    expect(transport.listeners).toBe(1);
    source.set({ mode: 'paused' });
    expect(transport.listeners).toBe(1);
    source.set({ mode: 'off' });
    expect(transport.listeners).toBe(0);
  });

  it('subscribes at once when it starts switched on', async () => {
    const { transport } = startWith('inspect');
    expect(transport.listeners).toBe(1);
    await tick();
  });

  it('reads the list once more when the mode turns on', async () => {
    const { transport, source, notes } = startWith('off');
    await tick();
    transport.impl.list = async () => [makeNote(1), makeNote(2)];
    source.set({ mode: 'inspect' });
    await tick();
    expect(notes.store.get().notes).toHaveLength(2);
  });

  it('unsubscribes when the tab is hidden and resubscribes and reloads when it returns', async () => {
    const { transport, notes } = startWith('inspect');
    await tick();
    setVisibility('hidden');
    expect(transport.listeners).toBe(0);
    transport.impl.list = async () => [makeNote(1), makeNote(3)];
    setVisibility('visible');
    expect(transport.listeners).toBe(1);
    await tick();
    expect(notes.store.get().notes.map((n) => n.id)).toEqual([1, 3]);
  });

  it('does not subscribe when the mode turns on in a hidden tab', async () => {
    const { transport, source } = startWith('off');
    await tick();
    setVisibility('hidden');
    source.set({ mode: 'inspect' });
    expect(transport.listeners).toBe(0);
    setVisibility('visible');
    expect(transport.listeners).toBe(1);
  });

  it('refreshes the count of notes without a stream when the tab returns', async () => {
    const { transport, notes } = startWith('off');
    await tick();
    setVisibility('hidden');
    transport.impl.list = async () => [makeNote(1), makeNote(2)];
    setVisibility('visible');
    await tick();
    expect(transport.listeners).toBe(0);
    expect(notes.store.get().notes).toHaveLength(2);
  });

  it('keeps an event that arrives while the list of a resubscription loads', async () => {
    const { transport, source } = startWith('off');
    await tick();
    let release: (value: Note[]) => void = () => {};
    transport.impl.list = () => new Promise((resolve) => (release = resolve));
    source.set({ mode: 'inspect' });
    transport.emit({ type: 'upsert', note: makeNote(9) });
    release([makeNote(1)]);
    await tick();
    expect(current?.store.get().notes.map((n) => n.id)).toEqual([1, 9]);
  });

  it('does not watch the address while the mode is off and catches up when it turns on', async () => {
    const { notes, source } = startWith('off');
    await tick();
    history.pushState({}, '', '/b');
    await addressSettled();
    expect(notes.store.get().path).toBe('/a');
    source.set({ mode: 'inspect' });
    expect(notes.store.get().path).toBe('/b');
    history.pushState({}, '', '/c');
    await addressSettled();
    expect(notes.store.get().path).toBe('/c');
    source.set({ mode: 'off' });
    history.pushState({}, '', '/d');
    await addressSettled();
    expect(notes.store.get().path).toBe('/c');
  });

  it('ignores changes of the mode after destroy', async () => {
    const { transport, source, notes } = startWith('off');
    await tick();
    notes.destroy();
    source.set({ mode: 'inspect' });
    expect(transport.listeners).toBe(0);
    current = null;
  });
});
