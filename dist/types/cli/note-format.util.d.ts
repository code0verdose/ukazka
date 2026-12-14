import { type Note, type NoteStatus } from '../shared';
/** All statuses in lifecycle order. */
export declare const STATUS_ORDER: readonly NoteStatus[];
/** "1 шаг", "2 шага", "5 шагов". */
export declare function pluralSteps(count: number): string;
/** "open 2, review 1": statuses that occur, in lifecycle order. Empty for no notes. */
export declare function formatSummary(notes: readonly Note[]): string;
/**
 * Text form of a note for the agent. Empty fields are left out.
 * `attachmentPath` turns a stored file name into the absolute path to print.
 * With `root`, a place in code is printed only if it also resolves to a spot inside the project.
 */
export declare function formatNote(note: Note, attachmentPath: (file: string) => string, root?: string): string;
/** Like `formatNote`, but a note that cannot be formatted becomes one line: it must not hide the rest. */
export declare function formatNoteSafely(note: Note, attachmentPath: (file: string) => string, root?: string): string;
