// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type AnchorIndex, createAnchorIndex } from './anchor-index.service';
import { makeNote, modeSource } from './notes.test-helpers';

type Spy = ReturnType<typeof vi.fn>;
interface FakeObserver {
  observe: Spy;
  disconnect: Spy;
  trigger(): void;
}

let index: AnchorIndex | null = null;
let observers: FakeObserver[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  observers = [];
  class Fake implements FakeObserver {
    observe = vi.fn();
    disconnect = vi.fn();
    private readonly callback: () => void;
    constructor(callback: () => void) {
      this.callback = callback;
      observers.push(this);
    }
    trigger() {
      this.callback();
    }
  }
  vi.stubGlobal('MutationObserver', Fake);
  document.body.innerHTML = '<div id="target-1"></div>';
});

afterEach(() => {
  index?.destroy();
  index = null;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const live = () => observers.filter((o) => o.disconnect.mock.calls.length === 0);

describe('observer lifetime', () => {
  it('has no observer and no timer while the mode is off', () => {
    index = createAnchorIndex(modeSource('off'));
    expect(observers).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('observes the page once the mode is on and lets go when it turns off', () => {
    const source = modeSource('off');
    index = createAnchorIndex(source);
    source.set({ mode: 'inspect' });
    expect(live()).toHaveLength(1);
    expect(observers[0]?.observe).toHaveBeenCalledWith(document.documentElement, {
      childList: true,
      subtree: true,
    });
    observers[0]?.trigger();
    expect(vi.getTimerCount()).toBe(1);
    source.set({ mode: 'off' });
    expect(live()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps the observer when the mode moves between inspect and paused', () => {
    const source = modeSource('inspect');
    index = createAnchorIndex(source);
    source.set({ mode: 'paused' });
    expect(observers).toHaveLength(1);
    expect(live()).toHaveLength(1);
  });

  it('starts observing at once when created with the mode on', () => {
    index = createAnchorIndex(modeSource('paused'));
    expect(live()).toHaveLength(1);
  });

  it('drops the cache when the mode turns on', () => {
    const source = modeSource('off');
    index = createAnchorIndex(source);
    const note = makeNote(1);
    document.body.innerHTML = '';
    expect(index.find(note)).toBeNull();
    document.body.innerHTML = '<div id="target-1"></div>';
    expect(index.find(note)).toBeNull(); // a cached miss, nothing watches the page yet
    source.set({ mode: 'inspect' });
    expect(index.find(note)?.id).toBe('target-1');
  });

  it('tells listeners about page changes while on, and stops for good after destroy', () => {
    const source = modeSource('inspect');
    index = createAnchorIndex(source);
    const listener = vi.fn();
    index.subscribe(listener);
    observers[0]?.trigger();
    vi.advanceTimersByTime(200);
    expect(listener).toHaveBeenCalledTimes(1);
    index.destroy();
    source.set({ mode: 'off' });
    source.set({ mode: 'inspect' });
    expect(live()).toHaveLength(0);
  });
});
