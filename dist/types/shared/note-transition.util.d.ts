import type { Attachment, CreateNoteInput, Note, NoteAction, NoteActionType, NoteStatus } from './note.types';
interface TransitionRule {
    readonly from: readonly NoteStatus[];
    readonly to: NoteStatus | ((from: NoteStatus) => NoteStatus);
}
/** The single source of truth for the note lifecycle (docs/architecture/overview.md, section 3). */
export declare const TRANSITIONS: Readonly<Record<NoteActionType, TransitionRule>>;
/** Status after the action, or null when the action is not allowed from this status. */
export declare function nextStatus(from: NoteStatus, action: NoteActionType): NoteStatus | null;
export interface ActionContext {
    /** ISO 8601 timestamp of the action. */
    at: string;
    /** Agent name for agent actions. */
    agent?: string;
    /** Attachments already saved to disk for this message. */
    attachments?: Attachment[];
}
/** Builds a new note in the "open" status from the overlay's input. */
export declare function createNote(id: number, input: CreateNoteInput, context: ActionContext): Note;
/**
 * Applies an action and returns a new note; the input is not mutated.
 * Throws InvalidTransitionError when the status does not allow the action
 * and NoteValidationError when the action's payload is invalid.
 */
export declare function applyAction(note: Note, action: NoteAction, context: ActionContext): Note;
export {};
