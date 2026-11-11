import { type FSWatcher, watch } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { NOTES_DIR, type Note, type NoteEvent } from '../shared';
import { createNoteRepository } from './note.repository';
import { assertStorageNotLinked, storagePath } from './storage.util';

export interface NoteEventsOptions {
  root: string;
  /** Fallback full rescan interval; the file watcher normally reacts first. Default 2000. */
  pollMs?: number;
  /** Pause that merges a burst of file system events into one rescan. Default 25. */
  debounceMs?: number;
  onWarning?: (message: string) => void;
  /** File watcher factory; tests replace it. Defaults to `fs.watch`. */
  watchFn?: typeof watch;
}

export interface NoteEventsService {
  /** Takes the first snapshot and starts watching. Safe to call repeatedly. */
  ensureStarted(): Promise<void>;
  /** Starts the service if needed. Returns a function that removes the listener. */
  subscribe(listener: (event: NoteEvent) => void): () => void;
  /**
   * Like `subscribe`, but first hands the listener the current state of every note as `upsert`
   * events (ascending by id). Snapshot and subscription happen in one synchronous step, so no
   * change falls between them and none is delivered twice.
   */
  subscribeWithSnapshot(listener: (event: NoteEvent) => void): Promise<() => void>;
  /** Stops watching and polling and forgets all listeners. */
  close(): Promise<void>;
}

/**
 * Watches the notes directory and tells listeners about every change, whoever made it:
 * the handler in this process or the CLI in another one. A state is announced once.
 */
export function createNoteEventsService(options: NoteEventsOptions): NoteEventsService {
  const pollMs = options.pollMs ?? 2000;
  const debounceMs = options.debounceMs ?? 25;
  const repository = createNoteRepository({
    root: options.root,
    ...(options.onWarning ? { onWarning: options.onWarning } : {}),
  });
  const watchFn = options.watchFn ?? watch;
  const dir = storagePath(options.root, NOTES_DIR);
  const warn =
    options.onWarning ?? ((message: string) => process.stderr.write(`ukazka: ${message}\n`));
  /** Last message printed per kind of problem: the same cause is reported once until it clears. */
  const reported = new Map<string, string>();
  const listeners = new Set<(event: NoteEvent) => void>();
  /** id → serialised note as last announced. */
  const known = new Map<number, string>();

  let started: Promise<void> | null = null;
  let closed = false;
  let watcher: FSWatcher | null = null;
  /** Identity of the directory the watcher was installed on. */
  let watchedDir: string | null = null;
  let poll: NodeJS.Timeout | null = null;
  let pending: NodeJS.Timeout | null = null;
  let scanning: Promise<void> | null = null;
  let rescanRequested = false;

  function reportOnce(kind: string, error: unknown, what: string): void {
    const message = `${what}: ${error instanceof Error ? error.message : String(error)}`;
    if (reported.get(kind) === message) return;
    reported.set(kind, message);
    warn(message);
  }

  function dropWatcher(): void {
    watcher?.close();
    watcher = null;
    watchedDir = null;
  }

  /**
   * Keeps one working watcher on the notes directory: installs it, replaces it after an error
   * and after the directory was deleted and created again (the old watcher watches nothing).
   */
  async function ensureWatcher(): Promise<void> {
    if (closed) return;
    const info = await stat(dir).catch(() => null);
    if (!info) {
      dropWatcher();
      return;
    }
    const identity = `${info.ino}:${info.birthtimeMs}`;
    if (watcher && watchedDir === identity) return;
    dropWatcher();
    try {
      const next = watchFn(dir, schedule);
      next.on('error', (error) => {
        reportOnce('watch', error, 'file watcher failed, replacing it');
        if (watcher === next) dropWatcher();
      });
      watcher = next;
      watchedDir = identity;
      reported.delete('watch');
    } catch (error) {
      reportOnce('watch', error, 'cannot watch the notes directory, polling only');
    }
  }

  function emit(event: NoteEvent): void {
    for (const listener of [...listeners]) {
      try {
        listener(event);
      } catch {
        // A failing listener must not stop the others.
      }
    }
  }

  async function scanOnce(announce: boolean): Promise<void> {
    const notes = await repository.list();
    const seen = new Set<number>();
    for (const note of notes) {
      seen.add(note.id);
      const serialised = JSON.stringify(note);
      if (known.get(note.id) === serialised) continue;
      known.set(note.id, serialised);
      if (announce) emit({ type: 'upsert', note: note as Note });
    }
    for (const id of [...known.keys()]) {
      if (seen.has(id)) continue;
      known.delete(id);
      if (announce) emit({ type: 'remove', id });
    }
  }

  /** One scan at a time; a request that arrives mid-scan triggers exactly one more. */
  function rescan(): Promise<void> {
    if (closed) return Promise.resolve();
    if (scanning) {
      rescanRequested = true;
      return scanning;
    }
    scanning = (async () => {
      try {
        do {
          rescanRequested = false;
          try {
            await scanOnce(true);
            reported.delete('scan');
          } catch (error) {
            reportOnce('scan', error, 'cannot read the notes directory');
          }
          await ensureWatcher();
        } while (rescanRequested && !closed);
      } finally {
        scanning = null;
      }
    })();
    return scanning;
  }

  function schedule(): void {
    if (closed || pending) return;
    pending = setTimeout(() => {
      pending = null;
      void rescan();
    }, debounceMs);
    pending.unref();
  }

  async function start(): Promise<void> {
    await assertStorageNotLinked(options.root);
    await mkdir(dir, { recursive: true });
    await scanOnce(false);
    if (closed) return;
    await ensureWatcher();
    poll = setInterval(schedule, pollMs);
    poll.unref();
    // Anything written between the snapshot and the watcher start.
    schedule();
  }

  /** A failed start is forgotten, so the next request tries again; the cause is printed once. */
  function ensureStarted(): Promise<void> {
    if (closed) return Promise.resolve();
    started ??= start().catch((error: unknown) => {
      started = null;
      reportOnce('start', error, 'cannot start watching the notes directory');
      throw error;
    });
    return started;
  }

  return {
    ensureStarted,
    subscribe(listener) {
      listeners.add(listener);
      void ensureStarted().catch(() => undefined);
      return () => {
        listeners.delete(listener);
      };
    },
    async subscribeWithSnapshot(listener) {
      await ensureStarted();
      // No await below: `known` only changes together with an emit, in the same synchronous
      // step, so the snapshot plus the later events cover every state exactly once.
      const snapshot = [...known.entries()].sort(([a], [b]) => a - b);
      if (!closed) {
        for (const [, serialised] of snapshot) {
          listener({ type: 'upsert', note: JSON.parse(serialised) as Note });
        }
        listeners.add(listener);
      }
      return () => {
        listeners.delete(listener);
      };
    },
    async close() {
      closed = true;
      listeners.clear();
      if (pending) clearTimeout(pending);
      if (poll) clearInterval(poll);
      watcher?.close();
      await started?.catch(() => undefined);
      await scanning;
    },
  };
}
