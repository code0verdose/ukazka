import type { Note, NoteEvent } from '../../shared';
import { createStore } from '../shell/overlay.store';
import type { Store } from '../shell/overlay-context.types';
import type { NotesTransport } from '../transport';
import { watchLocation } from './location-watch.util';
import { isNetworkError } from './notes-error.util';

export type LoadPhase = 'loading' | 'ready' | 'error';

export interface NotesState {
  /** Every note the server knows, oldest first. */
  notes: readonly Note[];
  phase: LoadPhase;
  /** False after a call failed to reach the server; true again after any answer. */
  online: boolean;
  /** Path of the page being shown. */
  path: string;
}

export interface NotesStore {
  readonly store: Store<NotesState>;
  /** Loads the whole list. The shown notes stay while it runs. */
  reload(): Promise<void>;
  /** Puts a note (an answer of the server) into the list unless the list holds a newer copy. */
  apply(note: Note): void;
  /** Records the outcome of a call so the connection indicator stays honest. */
  report(error: unknown): void;
  destroy(): void;
}

function sorted(notes: Iterable<Note>): Note[] {
  return [...notes].sort((a, b) => a.id - b.id);
}

/**
 * Notes as the overlay knows them: loaded once, kept current by the live subscription, refreshed
 * when the tab returns, and aware of the page address.
 */
export function createNotesStore(transport: NotesTransport): NotesStore {
  const store = createStore<NotesState>({
    notes: [],
    phase: 'loading',
    online: true,
    path: location.pathname,
  });
  const byId = new Map<number, Note>();

  /** Set while a list request is in flight: what changed meanwhile wins over its snapshot. */
  let pending: { touched: Set<number>; removed: Set<number> } | null = null;
  let destroyed = false;

  const publish = (patch: Partial<NotesState> = {}) =>
    store.set({ notes: sorted(byId.values()), ...patch });

  function put(note: Note): void {
    const existing = byId.get(note.id);
    if (existing && existing.updatedAt > note.updatedAt) return;
    byId.set(note.id, note);
    pending?.touched.add(note.id);
    pending?.removed.delete(note.id);
    publish({ online: true });
  }

  function onEvent(event: NoteEvent): void {
    if (event.type === 'upsert') {
      put(event.note);
      return;
    }
    byId.delete(event.id);
    pending?.removed.add(event.id);
    pending?.touched.delete(event.id);
    publish({ online: true });
  }

  async function reload(): Promise<void> {
    const mine = { touched: new Set<number>(), removed: new Set<number>() };
    pending = mine;
    // A retry after a failed first load shows the loading state again.
    if (store.get().phase === 'error') store.set({ phase: 'loading' });
    try {
      const list = await transport.list();
      if (destroyed) return;
      const next = new Map<number, Note>();
      for (const note of list) {
        if (mine.removed.has(note.id)) continue;
        const known = byId.get(note.id);
        next.set(note.id, known && known.updatedAt > note.updatedAt ? known : note);
      }
      for (const id of mine.touched) {
        const note = byId.get(id);
        if (note) next.set(id, note);
      }
      byId.clear();
      for (const [id, note] of next) byId.set(id, note);
      publish({ phase: 'ready', online: true });
    } catch (error) {
      if (destroyed) return;
      // A server that answers with a failure is reachable; only a missing answer means offline.
      store.set({
        phase: store.get().phase === 'ready' ? 'ready' : 'error',
        online: !isNetworkError(error),
      });
    } finally {
      if (pending === mine) pending = null;
    }
  }

  const stopLive = transport.subscribe(onEvent);

  const syncPath = () => store.set({ path: location.pathname });
  const stopLocation = watchLocation(syncPath);

  const onVisible = () => {
    if (document.visibilityState === 'visible') void reload();
  };
  const onOnline = () => void reload();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);

  void reload();

  return {
    store,
    reload,
    apply: put,
    report(error) {
      if (isNetworkError(error)) store.set({ online: false });
    },
    destroy() {
      destroyed = true;
      stopLive();
      stopLocation();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    },
  };
}
