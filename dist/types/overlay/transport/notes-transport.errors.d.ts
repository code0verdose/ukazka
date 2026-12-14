import type { ApiErrorCode } from '../../shared';
/** Codes of the handler's error body, plus `network` for a request that never got an answer. */
export type TransportErrorCode = ApiErrorCode | 'network';
/** Failure of a transport call: the handler's `{ error: { code, message } }` or a network problem. */
export declare class NotesTransportError extends Error {
    readonly code: TransportErrorCode;
    /** HTTP status, when an answer arrived. */
    readonly status?: number;
    constructor(code: TransportErrorCode, message: string, status?: number);
}
/** Narrows an unknown code from the wire to a known one; anything else is `internal`. */
export declare function toApiErrorCode(value: unknown): ApiErrorCode;
