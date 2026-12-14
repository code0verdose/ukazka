import { watch } from 'node:fs';
import { type NoteEvent } from '../shared';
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
export declare function createNoteEventsService(options: NoteEventsOptions): NoteEventsService;
