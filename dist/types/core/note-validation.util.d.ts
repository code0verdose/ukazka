import { type CreateNoteInput, type UserAction } from '../shared';
/** Validates the body of POST /api/notes by hand and drops unknown fields. */
export declare function parseCreateNoteInput(raw: unknown): CreateNoteInput;
/** Validates the body of POST /api/notes/:id/actions. Agent actions are refused: CLI only. */
export declare function parseUserAction(raw: unknown): UserAction;
