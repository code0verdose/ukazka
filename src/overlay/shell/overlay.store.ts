import type { OverlayState, Store, StoreListener } from './overlay-context.types';

export function createStore<T extends object>(initial: T): Store<T> {
  let state: Readonly<T> = initial;
  const listeners = new Set<StoreListener<T>>();
  const queue: Array<[Readonly<T>, Readonly<T>]> = [];
  let flushing = false;

  // Nested `set` calls made by listeners are queued, so every listener sees states in order.
  function flush(): void {
    if (flushing) return;
    flushing = true;
    try {
      for (let next = queue.shift(); next; next = queue.shift()) {
        for (const listener of [...listeners]) {
          try {
            listener(next[0], next[1]);
          } catch (error) {
            console.error('[ukazka] store listener failed', error);
          }
        }
      }
    } finally {
      flushing = false;
    }
  }

  return {
    get: () => state,
    set(patch) {
      const keys = Object.keys(patch) as Array<keyof T>;
      if (!keys.some((key) => !Object.is(state[key], patch[key]))) return;
      const prev = state;
      state = { ...state, ...patch };
      queue.push([state, prev]);
      flush();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function createOverlayStore(): Store<OverlayState> {
  return createStore<OverlayState>({
    mode: 'off',
    hovered: null,
    selected: null,
    xray: false,
    panel: 'none',
  });
}
