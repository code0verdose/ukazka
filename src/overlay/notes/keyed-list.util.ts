export interface KeyedItem<K> {
  key: K;
  /** Same signature, same node: the node is kept as is. */
  signature: string;
  build(): HTMLElement;
}

/**
 * Updates a list in place: nodes of unchanged items are reused, so focus and scroll position inside
 * them survive a refresh. The container is only touched when the set or order of nodes differs.
 */
export function createKeyedList<K>(container: HTMLElement) {
  let nodes = new Map<K, { signature: string; node: HTMLElement }>();

  return {
    update(items: readonly KeyedItem<K>[]): void {
      const next = new Map<K, { signature: string; node: HTMLElement }>();
      for (const item of items) {
        const known = nodes.get(item.key);
        next.set(
          item.key,
          known && known.signature === item.signature
            ? known
            : { signature: item.signature, node: item.build() },
        );
      }
      nodes = next;
      const wanted = items.map((item) => (next.get(item.key) as { node: HTMLElement }).node);
      const current = Array.from(container.children);
      const same =
        wanted.length === current.length && wanted.every((node, i) => node === current[i]);
      if (!same) container.replaceChildren(...wanted);
    },
  };
}
