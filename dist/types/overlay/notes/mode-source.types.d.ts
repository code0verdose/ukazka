import type { OverlayMode } from '../shell/overlay-context.types';
/** The part of the overlay store the notes module reads: whether the overlay is switched on. */
export interface ModeSource {
    get(): {
        readonly mode: OverlayMode;
    };
    subscribe(listener: (state: {
        readonly mode: OverlayMode;
    }, prev: {
        readonly mode: OverlayMode;
    }) => void): () => void;
}
