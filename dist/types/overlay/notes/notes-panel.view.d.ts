import type { Note } from '../../shared';
import type { OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import type { NotesStore } from './notes.store';
/**
 * The list on the right: active notes and history, with a loading, an error and an empty state.
 * It is built once and updated in place, so keyboard focus stays on a row while updates arrive.
 */
export declare function mountNotesPanel(ctx: OverlayContext, notes: NotesStore, anchors: AnchorIndex, onOpen: (note: Note) => void): () => void;
