import type { EventBus } from './overlay-context.types';

type Handler = (payload: never) => void;

export function createEventBus<E extends object>(): EventBus<E> {
  const handlers = new Map<keyof E, Set<Handler>>();

  return {
    on(type, handler) {
      let set = handlers.get(type);
      if (!set) {
        set = new Set();
        handlers.set(type, set);
      }
      set.add(handler as Handler);
      return () => {
        set.delete(handler as Handler);
      };
    },
    emit(type, payload) {
      const set = handlers.get(type);
      if (!set) return;
      for (const handler of [...set]) {
        try {
          (handler as (p: typeof payload) => void)(payload);
        } catch (error) {
          console.error('[ukazka] event handler failed', error);
        }
      }
    },
  };
}
