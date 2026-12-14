import type { ApiErrorCode, NoteActionType, NoteStatus } from './note.types';
/** Base class: every domain error carries the API error code it maps to. */
export declare class UkazkaError extends Error {
    readonly code: ApiErrorCode;
    constructor(code: ApiErrorCode, message: string);
}
export declare class InvalidTransitionError extends UkazkaError {
    constructor(id: number, from: NoteStatus, action: NoteActionType);
}
export declare class NoteValidationError extends UkazkaError {
    constructor(message: string);
}
export declare class NoteNotFoundError extends UkazkaError {
    constructor(id: number);
}
