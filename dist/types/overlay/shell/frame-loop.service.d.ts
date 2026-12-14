export interface FrameLoop {
    /** Makes sure a tick runs in the next frame. Many requests in a frame cost one tick. */
    request(): void;
    stop(): void;
}
/**
 * A requestAnimationFrame loop that only runs while it is needed: it is started by `request` and
 * keeps going for as long as `tick` returns true.
 */
export declare function createFrameLoop(tick: () => boolean): FrameLoop;
