import type { OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import type { NotesStore } from './notes.store';
import type { WindowHost } from './window-host.controller';
export interface ThreadController {
    open(id: number): void;
    /** The id of the note whose conversation is open, if any. */
    openId(): number | null;
    destroy(): void;
}
/** The conversation of one note: messages, and the actions its status allows. */
export declare function setupThreadWindow(ctx: OverlayContext, notes: NotesStore, anchors: AnchorIndex, host: WindowHost): ThreadController;
