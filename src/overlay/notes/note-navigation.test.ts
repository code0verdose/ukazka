// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { createOverlayContext } from '../shell/overlay-context.service';
import { type AnchorIndex, createAnchorIndex } from './anchor-index.service';
import {
  createNoteNavigation,
  type NavigationDeps,
  PENDING_NOTE_KEY,
} from './note-navigation.controller';
import { createNotesStore, type NotesStore } from './notes.store';
import { fakeTransport, makeNote, modeSource, tick } from './notes.test-helpers';

let bundle: ReturnType<typeof createOverlayContext>;
let notes: NotesStore;
let anchors: AnchorIndex;
let thread: { open: Mock<(id: number) => void> };
let memory: Map<string, string>;
let deps: NavigationDeps & { navigate: Mock<(url: string) => void> };

function build(initial = [makeNote(1, 'open', '/'), makeNote(2, 'review', '/pricing')]) {
  const transport = fakeTransport(initial);
  bundle = createOverlayContext({ transport });
  notes = createNotesStore(transport, modeSource());
  anchors = createAnchorIndex(modeSource());
  thread = { open: vi.fn<(id: number) => void>() };
  const navigation = createNoteNavigation(bundle.ctx, notes, anchors, thread, deps);
  return navigation;
}

beforeEach(() => {
  document.body.innerHTML = '<div id="target-1"></div><div id="target-2"></div>';
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(
    'http://localhost:5180/',
  );
  memory = new Map();
  deps = {
    navigate: vi.fn<(url: string) => void>(),
    storage: {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => void memory.set(key, value),
      removeItem: (key) => void memory.delete(key),
    },
  };
});

afterEach(() => {
  notes?.destroy();
  anchors?.destroy();
  bundle?.destroy();
});

describe('a note of this page', () => {
  it('scrolls to the element and opens the conversation', async () => {
    const navigation = build();
    await tick();
    const scroll = vi.fn();
    (document.getElementById('target-1') as HTMLElement).scrollIntoView = scroll;
    navigation.openNote(notes.store.get().notes[0] as never);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(thread.open).toHaveBeenCalledWith(1);
    expect(deps.navigate).not.toHaveBeenCalled();
  });

  it('scrolls without animation when the visitor asked for less motion', async () => {
    const navigation = build();
    await tick();
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduce') })) as never;
    const scroll = vi.fn();
    (document.getElementById('target-1') as HTMLElement).scrollIntoView = scroll;
    navigation.openNote(notes.store.get().notes[0] as never);
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });
});

describe('a note of another page', () => {
  it('remembers the wish and goes to the page', async () => {
    const navigation = build();
    await tick();
    navigation.openNote(notes.store.get().notes[1] as never);
    expect(memory.get(PENDING_NOTE_KEY)).toBe('2');
    expect(deps.navigate).toHaveBeenCalledWith('http://localhost:5180/pricing');
    expect(thread.open).not.toHaveBeenCalled();
  });

  it('does not go anywhere when the stored address would leave the origin', async () => {
    const evil = makeNote(3, 'open', '//evil.example/x', {
      page: { url: 'javascript:alert(1)', path: '//evil.example/x' },
    });
    const navigation = build([evil]);
    await tick();
    navigation.openNote(evil);
    expect(deps.navigate).not.toHaveBeenCalled();
    expect(memory.size).toBe(0);
  });

  it('still goes when storage is unavailable', async () => {
    deps.storage = null;
    const navigation = build();
    await tick();
    navigation.openNote(notes.store.get().notes[1] as never);
    expect(deps.navigate).toHaveBeenCalled();
  });

  it('survives a storage that refuses to write', async () => {
    deps.storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    const navigation = build();
    await tick();
    navigation.openNote(notes.store.get().notes[1] as never);
    expect(deps.navigate).toHaveBeenCalled();
  });
});

describe('after the page loaded', () => {
  it('goes back to debug mode with the list and opens the remembered note once the notes are in', async () => {
    memory.set(PENDING_NOTE_KEY, '2');
    (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(
      'http://localhost:5180/pricing',
    );
    build();
    expect(bundle.ctx.store.get()).toMatchObject({ mode: 'inspect', panel: 'notes' });
    expect(thread.open).not.toHaveBeenCalled();
    await tick();
    expect(thread.open).toHaveBeenCalledWith(2);
    expect(memory.has(PENDING_NOTE_KEY)).toBe(false);
  });

  it('forgets the wish when the note is not on this page', async () => {
    memory.set(PENDING_NOTE_KEY, '2');
    build();
    await tick();
    expect(thread.open).not.toHaveBeenCalled();
  });

  it('ignores a damaged remembered value', async () => {
    memory.set(PENDING_NOTE_KEY, 'abc');
    build();
    await tick();
    expect(bundle.ctx.store.get().mode).toBe('off');
    expect(thread.open).not.toHaveBeenCalled();
  });

  it('gives up quietly when the list could not be loaded', async () => {
    memory.set(PENDING_NOTE_KEY, '2');
    const transport = fakeTransport();
    transport.impl.list = async () => {
      throw new Error('down');
    };
    bundle = createOverlayContext({ transport });
    notes = createNotesStore(transport, modeSource());
    anchors = createAnchorIndex(modeSource());
    thread = { open: vi.fn<(id: number) => void>() };
    createNoteNavigation(bundle.ctx, notes, anchors, thread, deps);
    await tick();
    expect(thread.open).not.toHaveBeenCalled();
  });

  it('does not break when session storage throws on read', () => {
    deps.storage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
      removeItem: () => {},
    };
    expect(() => build()).not.toThrow();
  });
});
