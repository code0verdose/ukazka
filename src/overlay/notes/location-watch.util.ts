type HistoryMethod = 'pushState' | 'replaceState';

const METHODS: readonly HistoryMethod[] = ['pushState', 'replaceState'];

/**
 * Calls `onChange` when the page address changes without a reload (history API, back and forward,
 * hash). The two history methods are wrapped for the lifetime of the watch and put back after.
 */
export function watchLocation(onChange: () => void): () => void {
  const originals = new Map<HistoryMethod, History[HistoryMethod]>();
  const wrappers = new Map<HistoryMethod, History[HistoryMethod]>();

  for (const name of METHODS) {
    const original = history[name];
    const wrapper = function (this: History, ...args: Parameters<History[HistoryMethod]>) {
      const result = original.apply(this, args);
      onChange();
      return result;
    };
    originals.set(name, original);
    wrappers.set(name, wrapper);
    history[name] = wrapper;
  }

  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);

  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
    for (const name of METHODS) {
      // Someone else wrapped on top of us: leave their wrapper in place.
      if (history[name] === wrappers.get(name)) history[name] = originals.get(name) as never;
    }
  };
}
