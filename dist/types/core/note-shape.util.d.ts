import { type Note } from '../shared';
/**
 * Checks the whole structure of a parsed note file and returns it typed. Error messages
 * name the field only, never its content. Throws on the first problem.
 */
export declare function assertNoteShape(value: unknown, expectedId: number): Note;
