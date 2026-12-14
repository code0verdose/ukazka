import { type Corner } from './dock-position.util';
interface DragOptions {
    /** The element a press starts the drag on. A press that does not move stays a normal click. */
    handle: HTMLElement;
    /** The element that moves. */
    dock: HTMLElement;
    onDrop(corner: Corner): void;
}
/** Moves the dock with `transform` while dragging, then snaps it to the nearest corner. */
export declare function attachDrag({ handle, dock, onDrop }: DragOptions): () => void;
export {};
