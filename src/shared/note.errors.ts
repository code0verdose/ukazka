import type { ApiErrorCode, NoteActionType, NoteStatus } from './note.types';

/** Base class: every domain error carries the API error code it maps to. */
export class UkazkaError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class InvalidTransitionError extends UkazkaError {
  constructor(id: number, from: NoteStatus, action: NoteActionType) {
    super('invalid_transition', `Note #${id} is "${from}": action "${action}" is not allowed`);
  }
}

export class NoteValidationError extends UkazkaError {
  constructor(message: string) {
    super('bad_request', message);
  }
}

export class NoteNotFoundError extends UkazkaError {
  constructor(id: number) {
    super('not_found', `Note #${id} not found`);
  }
}
