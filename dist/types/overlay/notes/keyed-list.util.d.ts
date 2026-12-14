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
export declare function createKeyedList<K>(container: HTMLElement): {
    update(items: readonly KeyedItem<K>[]): void;
};
