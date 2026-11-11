import type { Note } from '../../shared';
import type { OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import { navigationTarget } from './navigation-target.util';
import type { NotesStore } from './notes.store';

/** Session storage key that carries "open this note" across the page load. */
export const PENDING_NOTE_KEY = 'ukazka:open-note';

export interface NavigationDeps {
  navigate(url: string): void;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

export interface NoteNavigation {
  /** Scrolls to the note's element and opens the conversation; goes to the right page first if needed. */
  openNote(note: Note): void;
  destroy(): void;
}

function defaultStorage(): NavigationDeps['storage'] {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function defaultDeps(): NavigationDeps {
  return { navigate: (url) => location.assign(url), storage: defaultStorage() };
}

function readPending(storage: NavigationDeps['storage']): number | null {
  try {
    const raw = storage?.getItem(PENDING_NOTE_KEY);
    storage?.removeItem(PENDING_NOTE_KEY);
    const id = raw ? Number(raw) : Number.NaN;
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

/**
 * Leads the developer from a note in the list to the note on the page. A note of another page is
 * reached with a page load; the wish to open it survives the load in session storage and is
 * fulfilled once the notes are back.
 */
export function createNoteNavigation(
  ctx: OverlayContext,
  notes: NotesStore,
  anchors: AnchorIndex,
  thread: { open(id: number): void },
  deps: NavigationDeps = defaultDeps(),
): NoteNavigation {
  function show(note: Note): void {
    const element = anchors.find(note);
    if (element && typeof element.scrollIntoView === 'function') {
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      element.scrollIntoView({
        behavior: calm ? 'auto' : 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }
    thread.open(note.id);
  }

  function openNote(note: Note): void {
    if (note.page.path === notes.store.get().path) {
      show(note);
      return;
    }
    const target = navigationTarget(note.page, location.origin);
    if (!target) return;
    try {
      deps.storage?.setItem(PENDING_NOTE_KEY, String(note.id));
    } catch {
      // Without storage the page still opens; the conversation just has to be opened by hand.
    }
    deps.navigate(target);
  }

  let stopResume: (() => void) | null = null;
  const pending = readPending(deps.storage);
  if (pending !== null) {
    // The developer was in debug mode with the list open; come back to exactly that.
    ctx.store.set({ mode: 'inspect', panel: 'notes' });
    const finish = () => {
      const { phase, notes: all } = notes.store.get();
      if (phase === 'loading') return;
      stopResume?.();
      stopResume = null;
      const note = all.find((candidate) => candidate.id === pending);
      if (note && note.page.path === notes.store.get().path) show(note);
    };
    stopResume = notes.store.subscribe(finish);
    finish();
  }

  return {
    openNote,
    destroy() {
      stopResume?.();
    },
  };
}
