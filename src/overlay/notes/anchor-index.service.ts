import type { Note } from '../../shared';
import { resolveAnchor } from '../anchor';

/** Quiet time after the last DOM change before elements are looked up again. */
const SETTLE_MS = 150;

export interface AnchorIndex {
  /** The element a note points at, or null when it is not on the page. Cached until the DOM changes. */
  find(note: Note): Element | null;
  /** Called after the page changed and every lookup became stale. */
  subscribe(listener: () => void): () => void;
  destroy(): void;
}

/**
 * Finds the elements of notes by their anchors. The answer is cached per note; a removed element or
 * any change of the document (debounced) drops the cache, so a late-rendered element is picked up
 * and a vanished one is noticed without searching on every frame.
 */
export function createAnchorIndex(): AnchorIndex {
  const cache = new Map<number, Element | null>();
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  function settle(): void {
    timer = null;
    cache.clear();
    for (const listener of [...listeners]) listener();
  }

  const observer =
    typeof MutationObserver === 'function'
      ? new MutationObserver(() => {
          if (timer !== null) clearTimeout(timer);
          timer = setTimeout(settle, SETTLE_MS);
        })
      : null;
  observer?.observe(document.documentElement, { childList: true, subtree: true });

  return {
    find(note) {
      const known = cache.get(note.id);
      if (known === null || (known && known.isConnected)) return known;
      const found = resolveAnchor(note.anchor);
      cache.set(note.id, found);
      return found;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      observer?.disconnect();
      if (timer !== null) clearTimeout(timer);
      listeners.clear();
    },
  };
}
