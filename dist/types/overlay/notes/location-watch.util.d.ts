/** How often the address is compared where the Navigation API is missing. */
export declare const LOCATION_POLL_MS = 400;
/**
 * Calls `onChange` when the page address changes without a reload (history API, back and forward,
 * hash). Nothing of the page is replaced: the Navigation API (`currententrychange`) is used when
 * the browser has it, plus `popstate` and `hashchange`; otherwise `location.href` is compared on a
 * timer. Everything is released by the returned function.
 */
export declare function watchLocation(onChange: () => void): () => void;
