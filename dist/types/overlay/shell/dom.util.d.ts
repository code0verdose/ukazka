export type Child = Node | string | null | undefined | false;
/**
 * Creates an element. Strings become text nodes, so page-derived values never reach the DOM as
 * markup.
 */
export declare function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Record<string, string>, children?: readonly Child[]): HTMLElementTagNameMap[K];
