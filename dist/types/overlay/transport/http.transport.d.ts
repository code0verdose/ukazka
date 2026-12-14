import type { NotesTransport } from './notes-transport.types';
/**
 * Transport for the embedded mode: talks to the handler at `base` (origin + API_PREFIX).
 * Live updates share one EventSource, which is open only while someone is subscribed.
 */
export declare function createHttpTransport(base: string): NotesTransport;
