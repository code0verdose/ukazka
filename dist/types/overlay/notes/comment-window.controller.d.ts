import type { OverlayContext } from '../shell/overlay-context.types';
import type { NotesStore } from './notes.store';
import type { WindowHost } from './window-host.controller';
/** Opens the comment window on `pick` and turns what is typed into a note. */
export declare function setupCommentWindow(ctx: OverlayContext, notes: NotesStore, host: WindowHost): () => void;
