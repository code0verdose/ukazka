import { describe, expect, it, vi } from 'vitest';
import { createRegistry } from './registry.util';

describe('createRegistry', () => {
  it('lists items in insertion order and removes them', () => {
    const registry = createRegistry<string>();
    const removeA = registry.add('a');
    registry.add('b');
    expect(registry.list()).toEqual(['a', 'b']);
    removeA();
    expect(registry.list()).toEqual(['b']);
  });

  it('notifies subscribers on add and remove, not on a repeated remove', () => {
    const registry = createRegistry<number>();
    const listener = vi.fn();
    registry.subscribe(listener);
    const remove = registry.add(1);
    remove();
    remove();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('returns a stable snapshot until the content changes', () => {
    const registry = createRegistry<number>();
    registry.add(1);
    const first = registry.list();
    expect(registry.list()).toBe(first);
    registry.add(2);
    expect(registry.list()).not.toBe(first);
  });

  it('stops notifying after unsubscribe', () => {
    const registry = createRegistry<number>();
    const listener = vi.fn();
    const off = registry.subscribe(listener);
    off();
    registry.add(1);
    expect(listener).not.toHaveBeenCalled();
  });
});
