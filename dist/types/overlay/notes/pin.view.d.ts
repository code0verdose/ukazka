import type { Note } from '../../shared';
export interface PinView {
    readonly element: HTMLButtonElement;
    /** Redraws the face when the status changed. */
    update(note: Note): void;
    /** Moves the pin; null hides it. Writes only when something changed. */
    place(position: {
        x: number;
        y: number;
    } | null): void;
}
/** One pin: a 22px circle that tells the status by shape as well as by color. */
export declare function createPinView(note: Note, onOpen: () => void): PinView;
