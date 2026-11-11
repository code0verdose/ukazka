import type { Registry } from './overlay-context.types';

export function createRegistry<T>(): Registry<T> {
  let items: readonly T[] = [];
  const listeners = new Set<() => void>();

  function notify(): void {
    for (const listener of [...listeners]) listener();
  }

  return {
    add(item) {
      items = [...items, item];
      notify();
      return () => {
        if (!items.includes(item)) return;
        items = items.filter((existing) => existing !== item);
        notify();
      };
    },
    list: () => items,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
