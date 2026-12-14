import type { OverlayContext } from '../shell/overlay-context.types';
import type { AnchorIndex } from './anchor-index.service';
import type { NotesStore } from './notes.store';
/**
 * Pins for the active notes of this page while the mode is on. Pins are created and removed when
 * notes or the mode change; their places are read from the elements every frame, so they stay glued
 * to the content during scrolling, resizing and layout shifts.
 */
export declare function setupPins(ctx: OverlayContext, notes: NotesStore, anchors: AnchorIndex, openThread: (id: number) => void): () => void;
