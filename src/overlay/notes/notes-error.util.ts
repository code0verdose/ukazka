import { NotesTransportError } from '../transport';
import { NOTES_STRINGS } from './notes.strings.constant';

const BY_CODE = NOTES_STRINGS.errors;

/** Turns a failed transport call into a sentence for the developer. */
export function describeError(error: unknown): string {
  if (error instanceof NotesTransportError && error.code in BY_CODE) {
    return BY_CODE[error.code as keyof typeof BY_CODE];
  }
  return BY_CODE.generic;
}

export function isNetworkError(error: unknown): boolean {
  return error instanceof NotesTransportError && error.code === 'network';
}
