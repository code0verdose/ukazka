import type { CreateNoteInput, Note, NoteEvent, UserAction } from '../../shared';
export interface TransportCapabilities {
    /** Changes made elsewhere (by the agent) arrive without polling. */
    live: boolean;
    /** Images can be attached to a message. */
    attachments: boolean;
    /** An element screenshot can be captured (browser extension only). */
    screenshot: boolean;
}
/**
 * The only way the overlay reads and writes notes. The overlay never calls `fetch` itself,
 * so the same UI runs embedded in a dev server (HTTP) and inside a browser extension (bridge).
 */
export interface NotesTransport {
    readonly kind: 'http' | 'bridge';
    readonly capabilities: TransportCapabilities;
    list(): Promise<Note[]>;
    create(input: CreateNoteInput): Promise<Note>;
    act(id: number, action: UserAction): Promise<Note>;
    /** Returns an unsubscribe function. */
    subscribe(listener: (event: NoteEvent) => void): () => void;
    /** URL an <img> can load the attachment from. */
    attachmentUrl(file: string): string;
}
