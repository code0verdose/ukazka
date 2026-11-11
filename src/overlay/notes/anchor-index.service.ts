import type { Note } from '../../shared';
import { resolveAnchor } from '../anchor';
import type { ModeSource } from './mode-source.types';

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
 * and a vanished one is noticed without searching on every frame. The document is observed only
 * while the mode is on (pins and the notes panel need it); each switch-on starts with an empty cache.
 */
export function createAnchorIndex(mode: ModeSource): AnchorIndex {
  const cache = new Map<number, Element | null>();
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let observer: MutationObserver | null = null;
  let destroyed = false;

  function settle(): void {
    timer = null;
    cache.clear();
    for (const listener of [...listeners]) listener();
  }

  function start(): void {
    cache.clear();
    if (observer || typeof MutationObserver !== 'function') return;
    observer = new MutationObserver(() => {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(settle, SETTLE_MS);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  function stop(): void {
    observer?.disconnect();
    observer = null;
    if (timer !== null) clearTimeout(timer);
    timer = null;
    cache.clear();
  }

  if (mode.get().mode !== 'off') start();
  const stopMode = mode.subscribe((state, prev) => {
    if (destroyed || state.mode === prev.mode) return;
    if (prev.mode === 'off') start();
    else if (state.mode === 'off') stop();
  });

  return {
    find(note) {
      const known = cache.get(note.id);
      if (known === null || known?.isConnected) return known;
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
      destroyed = true;
      stopMode();
      stop();
      listeners.clear();
    },
  };
}
