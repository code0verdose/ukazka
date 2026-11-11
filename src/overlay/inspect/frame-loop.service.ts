export interface FrameLoop {
  /** Makes sure a tick runs in the next frame. Many requests in a frame cost one tick. */
  request(): void;
  stop(): void;
}

/**
 * A requestAnimationFrame loop that only runs while it is needed: it is started by `request` and
 * keeps going for as long as `tick` returns true.
 */
export function createFrameLoop(tick: () => boolean): FrameLoop {
  let id = 0;
  let stopped = false;

  function run(): void {
    id = 0;
    const again = tick();
    if (again && !id && !stopped) id = requestAnimationFrame(run);
  }

  return {
    request() {
      if (!id && !stopped) id = requestAnimationFrame(run);
    },
    stop() {
      stopped = true;
      if (id) cancelAnimationFrame(id);
      id = 0;
    },
  };
}
