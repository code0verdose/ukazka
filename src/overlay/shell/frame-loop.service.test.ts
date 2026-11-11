import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFrameLoop } from './frame-loop.service';

let queue: Array<() => void> = [];

beforeEach(() => {
  queue = [];
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => queue.push(cb));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    queue[id - 1] = () => {};
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function runFrame(): void {
  const callbacks = queue;
  queue = [];
  for (const cb of callbacks) cb();
}

describe('createFrameLoop', () => {
  it('does nothing until requested', () => {
    const tick = vi.fn(() => false);
    createFrameLoop(tick);
    runFrame();
    expect(tick).not.toHaveBeenCalled();
  });

  it('runs once per frame however many requests were made', () => {
    const tick = vi.fn(() => false);
    const loop = createFrameLoop(tick);
    loop.request();
    loop.request();
    loop.request();
    runFrame();
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('keeps running while the tick asks for more and then stops by itself', () => {
    let left = 3;
    const tick = vi.fn(() => --left > 0);
    const loop = createFrameLoop(tick);
    loop.request();
    for (let i = 0; i < 6; i++) runFrame();
    expect(tick).toHaveBeenCalledTimes(3);
    expect(queue).toHaveLength(0);
  });

  it('a request made from inside the tick does not double-schedule', () => {
    let count = 0;
    const loop = createFrameLoop(() => {
      count++;
      loop.request();
      return true;
    });
    loop.request();
    runFrame();
    expect(queue).toHaveLength(1);
    runFrame();
    expect(count).toBe(2);
  });

  it('can be started again after it went idle', () => {
    const tick = vi.fn(() => false);
    const loop = createFrameLoop(tick);
    loop.request();
    runFrame();
    loop.request();
    runFrame();
    expect(tick).toHaveBeenCalledTimes(2);
  });

  it('stop cancels the pending frame and ignores later requests', () => {
    const tick = vi.fn(() => true);
    const loop = createFrameLoop(tick);
    loop.request();
    loop.stop();
    runFrame();
    loop.request();
    runFrame();
    expect(tick).not.toHaveBeenCalled();
  });
});
