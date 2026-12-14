import type { Note } from '../../shared';
import type { ModeSource } from './mode-source.types';
export interface AnchorIndex {
    /** The element a note points at, or null when it is not on the page. Cached until the DOM changes. */
    find(note: Note): Element | null;
    /** Called after the page changed and every lookup became stale. */
    subscribe(listener: () => void): () => void;
    destroy(): void;
}
/**
 * Finds the elements of notes by their anchors. The answer is cached per note; a removed element or
 * any change of the document (debounced) drops the cache, so a late-rendered element is picked up
 * and a vanished one is noticed without searching on every frame. The document is observed only
 * while the mode is on (pins and the notes panel need it); each switch-on starts with an empty cache.
 */
export declare function createAnchorIndex(mode: ModeSource): AnchorIndex;
