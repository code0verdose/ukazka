import type { Note } from '../../shared';
import type { OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import type { NotesStore } from './notes.store';
/** Session storage key that carries "open this note" across the page load. */
export declare const PENDING_NOTE_KEY = "ukazka:open-note";
export interface NavigationDeps {
    navigate(url: string): void;
    storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}
export interface NoteNavigation {
    /** Scrolls to the note's element and opens the conversation; goes to the right page first if needed. */
    openNote(note: Note): void;
    destroy(): void;
}
/**
 * Leads the developer from a note in the list to the note on the page. A note of another page is
 * reached with a page load; the wish to open it survives the load in session storage and is
 * fulfilled once the notes are back.
 */
export declare function createNoteNavigation(ctx: OverlayContext, notes: NotesStore, anchors: AnchorIndex, thread: {
    open(id: number): void;
}, deps?: NavigationDeps): NoteNavigation;
