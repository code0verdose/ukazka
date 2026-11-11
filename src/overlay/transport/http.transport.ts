import type { NotesTransport } from './notes-transport.types';

/**
 * Transport for the embedded mode: talks to the handler at `base` (origin + API_PREFIX).
 * Placeholder until EPIC-002.
 */
export function createHttpTransport(_base: string): NotesTransport {
  throw new Error('Not implemented');
}
