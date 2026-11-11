import type { ApiErrorCode } from '../../shared';

/** Codes of the handler's error body, plus `network` for a request that never got an answer. */
export type TransportErrorCode = ApiErrorCode | 'network';

const API_ERROR_CODES: ReadonlySet<string> = new Set<ApiErrorCode>([
  'bad_request',
  'forbidden',
  'not_found',
  'invalid_transition',
  'too_large',
  'unsupported_media',
  'internal',
]);

/** Failure of a transport call: the handler's `{ error: { code, message } }` or a network problem. */
export class NotesTransportError extends Error {
  readonly code: TransportErrorCode;
  /** HTTP status, when an answer arrived. */
  readonly status?: number;

  constructor(code: TransportErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'NotesTransportError';
    this.code = code;
    if (status !== undefined) this.status = status;
  }
}

/** Narrows an unknown code from the wire to a known one; anything else is `internal`. */
export function toApiErrorCode(value: unknown): ApiErrorCode {
  return typeof value === 'string' && API_ERROR_CODES.has(value)
    ? (value as ApiErrorCode)
    : 'internal';
}
