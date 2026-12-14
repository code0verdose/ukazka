import type { Note } from '../../shared';
import type { Store } from '../shell/overlay-context.types';
import type { NotesTransport } from '../transport';
import type { ModeSource } from './mode-source.types';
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
/**
 * Notes as the overlay knows them: loaded once, refreshed when the tab returns, kept current by the
 * live subscription and aware of the page address. The subscription (one open connection) and the
 * address watcher exist only while the mode is on; the subscription also only while the tab is
 * visible. With the mode off the list is read with plain requests, enough for the count on the button.
 */
export declare function createNotesStore(transport: NotesTransport, mode: ModeSource): NotesStore;
