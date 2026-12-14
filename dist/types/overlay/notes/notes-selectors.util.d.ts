import { type Note } from '../../shared';
export interface BadgeValue {
    count: number;
    review: boolean;
}
export declare function isActive(note: Note): boolean;
/** Active notes of all pages, oldest first (the order of their numbers). */
export declare function activeNotes(notes: readonly Note[]): Note[];
/** Finished and cancelled notes, the most recently touched first. */
export declare function historyNotes(notes: readonly Note[]): Note[];
/** Active notes that belong to the page at `path`. */
export declare function pageNotes(notes: readonly Note[], path: string): Note[];
/**
 * Value for the floating button: how many active notes this page has; the dot is lit when any
 * note, on any page, waits for the developer's review.
 */
export declare function badgeOf(notes: readonly Note[], path: string): BadgeValue;
