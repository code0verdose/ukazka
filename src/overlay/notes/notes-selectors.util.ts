import { ACTIVE_STATUSES, HISTORY_STATUSES, type Note } from '../../shared';

export interface BadgeValue {
  count: number;
  review: boolean;
}

export function isActive(note: Note): boolean {
  return ACTIVE_STATUSES.includes(note.status);
}

/** Active notes of all pages, oldest first (the order of their numbers). */
export function activeNotes(notes: readonly Note[]): Note[] {
  return notes.filter(isActive).sort((a, b) => a.id - b.id);
}

/** Finished and cancelled notes, the most recently touched first. */
export function historyNotes(notes: readonly Note[]): Note[] {
  return notes
    .filter((note) => HISTORY_STATUSES.includes(note.status))
    .sort((a, b) =>
      a.updatedAt === b.updatedAt ? b.id - a.id : a.updatedAt < b.updatedAt ? 1 : -1,
    );
}

/** Active notes that belong to the page at `path`. */
export function pageNotes(notes: readonly Note[], path: string): Note[] {
  return activeNotes(notes).filter((note) => note.page.path === path);
}

/**
 * Value for the floating button: how many active notes this page has; the dot is lit when any
 * note, on any page, waits for the developer's review.
 */
export function badgeOf(notes: readonly Note[], path: string): BadgeValue {
  return {
    count: pageNotes(notes, path).length,
    review: notes.some((note) => note.status === 'review'),
  };
}
