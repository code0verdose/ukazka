/** Leftovers younger than this may belong to a write that is still going on. */
export declare const STALE_LEFTOVER_MS = 60000;
/**
 * Removes what failed writes leave behind, once it is old enough to be sure nobody is writing:
 * empty note files (a reservation whose write never came), `*.tmp` files and `*.reaper` files.
 * Returns how many files were removed.
 */
export declare function sweepStorage(root: string): Promise<number>;
