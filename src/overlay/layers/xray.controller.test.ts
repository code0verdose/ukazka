// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createOverlayContext } from '../shell/overlay-context.service';
import type { Box } from '../shell/overlay-context.types';
import { createXrayController } from './xray.controller';

type Call = { name: string; args: unknown[]; alpha: number };

let calls: Call[];
let observers: Array<{ observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }>;
let callbacks: Array<(records: unknown[]) => void>;

function fakeContext(): CanvasRenderingContext2D {
  const state: Record<string, unknown> = { globalAlpha: 1 };
  return new Proxy(state, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls.push({ name: key, args, alpha: target.globalAlpha as number });
      };
    },
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function setRect(element: Element, box: Box): void {
  element.getBoundingClientRect = () =>
    ({
      ...box,
      left: box.x,
      top: box.y,
      right: box.x + box.width,
      bottom: box.y + box.height,
      toJSON() {},
    }) as DOMRect;
}

const byId = (id: string) => document.getElementById(id) as HTMLElement;
/** Box fills only; the label backgrounds are drawn with a different opacity. */
const fills = () => calls.filter((c) => c.name === 'fillRect' && c.alpha < 0.5);

function setScroll(y: number): void {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
}

async function settle(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms + 40);
}

let bundle: ReturnType<typeof createOverlayContext>;
let controller: ReturnType<typeof createXrayController>;

beforeEach(() => {
  vi.useFakeTimers();
  calls = [];
  observers = [];
  callbacks = [];
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
      constructor(callback: (records: unknown[]) => void) {
        callbacks.push(callback);
        observers.push(this);
      }
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => fakeContext() as never,
  );
  document.body.innerHTML = '<div id="a"></div><div id="b"></div>';
  setRect(document.body, { x: 0, y: 0, width: 1000, height: 2000 });
  setRect(byId('a'), { x: 0, y: 100, width: 300, height: 100 });
  setRect(byId('b'), { x: 0, y: 400, width: 300, height: 100 });
  setScroll(0);
  bundle = createOverlayContext({
    transport: undefined as never,
  });
  controller = createXrayController(bundle.ctx);
});

afterEach(() => {
  controller.destroy();
  bundle.destroy();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const canvasLayer = () => bundle.ctx.layers.canvas;

describe('while the x-ray is off', () => {
  it('draws nothing and watches nothing', async () => {
    bundle.ctx.store.set({ mode: 'inspect' });
    await settle(500);
    expect(canvasLayer().querySelector('canvas')).toBeNull();
    expect(observers).toHaveLength(0);
    expect(calls).toHaveLength(0);
  });
});

describe('turning the x-ray on', () => {
  beforeEach(async () => {
    bundle.ctx.store.set({ mode: 'inspect', xray: true });
    await settle();
  });

  it('puts one canvas into the canvas layer and outlines every element', () => {
    expect(canvasLayer().querySelectorAll('canvas')).toHaveLength(1);
    expect(fills()).toHaveLength(3);
    expect(calls.some((c) => c.name === 'stroke')).toBe(true);
  });

  it('does nothing when the mode is off even if the flag stays set', async () => {
    bundle.ctx.store.set({ mode: 'off' });
    await settle();
    expect(canvasLayer().querySelector('canvas')).toBeNull();
  });

  it('draws the hovered element brighter', async () => {
    calls.length = 0;
    bundle.ctx.store.set({ hovered: byId('a') });
    await settle();
    const target = fills().find((c) => c.args[1] === 100);
    expect(target?.alpha).toBe(0.1);
  });

  it('moves the outlines with the page scroll in the next frame without reading every element', async () => {
    const read = vi.spyOn(byId('a'), 'getBoundingClientRect');
    calls.length = 0;
    setScroll(60);
    window.dispatchEvent(new Event('scroll'));
    await settle();
    expect(fills().map((c) => c.args[1])).toContain(40);
    expect(read).not.toHaveBeenCalled();
  });

  it('measures again only the elements inside a scrolled container', async () => {
    setRect(byId('a'), { x: 0, y: 150, width: 300, height: 100 });
    const outside = vi.spyOn(byId('b'), 'getBoundingClientRect');
    calls.length = 0;
    byId('a').dispatchEvent(new Event('scroll'));
    await settle();
    expect(fills().map((c) => c.args[1])).toContain(150);
    expect(outside).not.toHaveBeenCalled();
  });

  it('follows DOM changes after a delay', async () => {
    const extra = document.createElement('div');
    extra.id = 'c';
    document.body.append(extra);
    setRect(extra, { x: 0, y: 600, width: 50, height: 50 });
    calls.length = 0;
    callbacks[0]?.([{ target: document.body }]);
    await settle(50);
    expect(fills()).toHaveLength(0);
    await settle(150);
    expect(fills()).toHaveLength(4);
  });

  it('ignores changes made by the overlay itself', async () => {
    calls.length = 0;
    callbacks[0]?.([{ target: bundle.ctx.host }]);
    await settle(400);
    expect(calls).toHaveLength(0);
  });

  it('measures again after a page transition but not after one of the overlay itself', async () => {
    const extra = document.createElement('div');
    document.body.append(extra);
    setRect(extra, { x: 0, y: 600, width: 50, height: 50 });
    calls.length = 0;
    bundle.ctx.host.dispatchEvent(new Event('transitionend', { bubbles: true }));
    await settle(400);
    expect(fills()).toHaveLength(0);
    byId('a').dispatchEvent(new Event('transitionend', { bubbles: true }));
    await settle(400);
    expect(fills()).toHaveLength(4);
  });

  it('draws again on resize', async () => {
    calls.length = 0;
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(fills().length).toBeGreaterThan(0);
  });
});

describe('turning the x-ray off', () => {
  it('removes the canvas, stops the observers and ignores later events', async () => {
    bundle.ctx.store.set({ mode: 'inspect', xray: true });
    await settle();
    const watcher = observers[0];
    bundle.ctx.store.set({ xray: false });
    await settle();
    expect(canvasLayer().querySelector('canvas')).toBeNull();
    expect(watcher?.disconnect).toHaveBeenCalled();

    calls.length = 0;
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    callbacks[0]?.([{ target: document.body }]);
    await settle(500);
    expect(calls).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('can be turned on again', async () => {
    bundle.ctx.store.set({ mode: 'inspect', xray: true });
    await settle();
    bundle.ctx.store.set({ xray: false });
    bundle.ctx.store.set({ xray: true });
    await settle();
    expect(canvasLayer().querySelectorAll('canvas')).toHaveLength(1);
    expect(observers).toHaveLength(2);
  });

  it('destroy cleans up while running', async () => {
    bundle.ctx.store.set({ mode: 'inspect', xray: true });
    await settle();
    controller.destroy();
    expect(canvasLayer().querySelector('canvas')).toBeNull();
    expect(observers[0]?.disconnect).toHaveBeenCalled();
  });
});
