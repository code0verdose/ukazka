import type { NoteStatus } from '../../shared';
/**
 * Status as a shape plus a word, so it never depends on color alone: a dot, a ring, a question
 * mark, a check or a cross, followed by the label.
 */
export declare function createStatusBadge(status: NoteStatus): HTMLElement;
