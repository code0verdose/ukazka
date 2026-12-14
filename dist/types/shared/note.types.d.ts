/** Lifecycle stage of a note. Active: open, in_progress, question, review. History: done, dismissed. */
export type NoteStatus = 'open' | 'in_progress' | 'question' | 'review' | 'done' | 'dismissed';
export type MessageAuthor = 'user' | 'agent';
export type MessageKind = 
/** user: the original remark */
'comment'
/** user: an answer to the agent or an addition */
 | 'reply'
/** user: the fix was returned with a clarification */
 | 'reopen'
/** user: the fix was accepted */
 | 'accept'
/** user: the note was cancelled */
 | 'dismiss'
/** agent: clarification needed before fixing */
 | 'question'
/** agent: what was changed */
 | 'resolution';
/** JSX element position, path relative to the project root with forward slashes, 1-based. */
export interface SourceLoc {
    file: string;
    line: number;
    column: number;
}
export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** Everything the agent needs to find the element in code and the overlay to find it on the page again. */
export interface Anchor {
    /** Short unique CSS selector. */
    selector: string;
    /** Ancestor labels from the top down, the element itself last. */
    path: string[];
    tag: string;
    id?: string;
    classes?: string[];
    role?: string;
    /** Accessible label, if any. */
    label?: string;
    /** Trimmed text content, capped by LIMITS.anchorTextChars. */
    text?: string;
    /** Meaningful attributes: src, alt, href, name, type, placeholder. */
    attrs?: Record<string, string>;
    /** Source of the element itself (it carries the source attribute). */
    source?: SourceLoc;
    /** Source of the nearest ancestor that carries the attribute; distance is the number of steps up. */
    sourceNearest?: SourceLoc & {
        distance: number;
    };
    /** Zero-based index among elements sharing the same source value (rows rendered by a loop). */
    sourceIndex?: number;
    /** React component chain, nearest first. */
    components?: string[];
    /** Border box in document coordinates at the moment the note was created. */
    rect: Rect;
    /** Key computed styles. */
    styles?: Record<string, string>;
}
export type AttachmentMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
export interface Attachment {
    /** File name inside the attachments directory. */
    file: string;
    mime: AttachmentMime;
    bytes: number;
}
export interface Message {
    author: MessageAuthor;
    /** Agent name for agent messages, e.g. "claude" or "codex". */
    agent?: string;
    kind: MessageKind;
    text: string;
    /** Files changed, for a resolution. */
    files?: string[];
    attachments?: Attachment[];
    /** ISO 8601 timestamp. */
    at: string;
}
export interface PageRef {
    url: string;
    path: string;
    title?: string;
}
export interface Viewport {
    width: number;
    height: number;
    dpr: number;
}
export interface Note {
    id: number;
    status: NoteStatus;
    page: PageRef;
    viewport: Viewport;
    anchor: Anchor;
    /** Never empty: the first message is the user's comment. */
    thread: Message[];
    createdAt: string;
    updatedAt: string;
}
/** An image as it travels from the overlay to the handler. */
export interface AttachmentUpload {
    mime: string;
    dataBase64: string;
}
export interface CreateNoteInput {
    text: string;
    page: PageRef;
    viewport: Viewport;
    anchor: Anchor;
    attachments?: AttachmentUpload[];
}
/** Actions available to the developer, over HTTP. */
export type UserAction = {
    type: 'accept';
} | {
    type: 'reopen';
    text: string;
    attachments?: AttachmentUpload[];
} | {
    type: 'reply';
    text: string;
    attachments?: AttachmentUpload[];
} | {
    type: 'edit';
    text: string;
} | {
    type: 'dismiss';
};
/** Actions available to the agent, through the CLI only. */
export type AgentAction = {
    type: 'start';
} | {
    type: 'resolve';
    text: string;
    files?: string[];
} | {
    type: 'ask';
    text: string;
};
export type NoteAction = UserAction | AgentAction;
export type NoteActionType = NoteAction['type'];
export type NoteEvent = {
    type: 'upsert';
    note: Note;
} | {
    type: 'remove';
    id: number;
};
export type ApiErrorCode = 'bad_request' | 'forbidden' | 'not_found' | 'invalid_transition' | 'too_large' | 'unsupported_media' | 'internal';
export interface ApiErrorBody {
    error: {
        code: ApiErrorCode;
        message: string;
    };
}
