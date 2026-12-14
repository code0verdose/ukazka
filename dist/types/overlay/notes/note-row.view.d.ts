import type { Note } from '../../shared';
export interface RowOptions {
    /** The note belongs to the page being shown. */
    onThisPage: boolean;
    /** On this page, but its element cannot be found. */
    missing: boolean;
    onOpen(): void;
}
/**
 * One line of the list: number, status, the beginning of the remark, where it points and on which
 * page. History rows also carry the agent's answer and the files it changed.
 */
export declare function createNoteRow(note: Note, options: RowOptions, showAnswer: boolean): HTMLElement;
