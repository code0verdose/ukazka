export interface FileLockOptions {
    /** Total time to wait for a busy lock. Default 2000. */
    timeoutMs?: number;
    /** A lock file older than this is considered abandoned and is taken over. Default 10000. */
    staleMs?: number;
    /** Pause between attempts. Default 25. */
    retryMs?: number;
}
/** Suffix of the file that serialises the removal of an abandoned lock. */
export declare const REAPER_SUFFIX = ".reaper";
/**
 * Removes the lock file when it is older than `staleMs`; true when the next attempt may go.
 *
 * Several contenders can judge the same file stale. If each simply deleted it by name, a slow one
 * would delete the fresh lock that a faster one had put in its place. So only one contender at a
 * time may remove a lock (`<lock>.reaper`, created with `wx`), and it looks at the file again
 * after taking that right: a lock that is fresh by then is left alone.
 * `beforeRemove` runs after the right is taken, before the second look (a seam for tests).
 */
export declare function dropIfStale(lockPath: string, staleMs: number, beforeRemove?: () => Promise<void>): Promise<boolean>;
/**
 * Runs `task` while holding `<path>.lock`, created exclusively (`wx`). Protects a
 * read-modify-write cycle against other processes; the lock is released in `finally`.
 */
export declare function withFileLock<T>(path: string, task: () => Promise<T>, options?: FileLockOptions): Promise<T>;
