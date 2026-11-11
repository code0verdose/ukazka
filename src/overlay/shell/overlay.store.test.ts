import { describe, expect, it, vi } from 'vitest';
import { createOverlayStore, createStore } from './overlay.store';

describe('createStore', () => {
  it('merges a patch and notifies with the new and previous state', () => {
    const store = createStore({ a: 1, b: 'x' });
    const listener = vi.fn();
    store.subscribe(listener);
    store.set({ a: 2 });
    expect(store.get()).toEqual({ a: 2, b: 'x' });
    expect(listener).toHaveBeenCalledWith({ a: 2, b: 'x' }, { a: 1, b: 'x' });
  });

  it('does not notify when nothing changed', () => {
    const store = createStore({ a: 1 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.set({ a: 1 });
    store.set({});
    expect(listener).not.toHaveBeenCalled();
  });

  it('unsubscribes', () => {
    const store = createStore({ a: 1 });
    const listener = vi.fn();
    const off = store.subscribe(listener);
    off();
    store.set({ a: 2 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('delivers nested updates after the current round, in order', () => {
    const store = createStore({ n: 0 });
    const seen: string[] = [];
    store.subscribe((s) => {
      seen.push(`first:${s.n}`);
      if (s.n === 1) store.set({ n: 2 });
    });
    store.subscribe((s) => seen.push(`second:${s.n}`));
    store.set({ n: 1 });
    expect(seen).toEqual(['first:1', 'second:1', 'first:2', 'second:2']);
  });

  it('survives a throwing listener', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = createStore({ n: 0 });
    const ok = vi.fn();
    store.subscribe(() => {
      throw new Error('boom');
    });
    store.subscribe(ok);
    store.set({ n: 1 });
    store.set({ n: 2 });
    expect(ok).toHaveBeenCalledTimes(2);
    error.mockRestore();
  });
});

describe('createOverlayStore', () => {
  it('starts switched off with nothing picked', () => {
    expect(createOverlayStore().get()).toEqual({
      mode: 'off',
      hovered: null,
      selected: null,
      xray: false,
      panel: 'none',
    });
  });
});
