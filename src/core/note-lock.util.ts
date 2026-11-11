import { randomUUID } from 'node:crypto';
import { open, readFile, stat, unlink } from 'node:fs/promises';
import { UkazkaError } from '../shared';

export interface FileLockOptions {
  /** Total time to wait for a busy lock. Default 2000. */
  timeoutMs?: number;
  /** A lock file older than this is considered abandoned and is taken over. Default 10000. */
  staleMs?: number;
  /** Pause between attempts. Default 25. */
  retryMs?: number;
}

/** Suffix of the file that serialises the removal of an abandoned lock. */
export const REAPER_SUFFIX = '.reaper';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

async function ageOf(path: string): Promise<number | null> {
  try {
    return Date.now() - (await stat(path)).mtimeMs;
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

/** How far ahead of our clock a file time may be before it counts as a broken clock, not skew. */
const CLOCK_SKEW_MS = 1000;

/** A file is abandoned when it is older than the limit, or dated well into the future. */
const isStale = (age: number, staleMs: number) => age < -CLOCK_SKEW_MS || age > staleMs;

/** Takes the right to remove abandoned locks of one note; false when someone else holds it. */
async function acquireReaper(reaperPath: string, staleMs: number): Promise<boolean> {
  try {
    await (await open(reaperPath, 'wx')).close();
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    // A reaper that died mid-removal must not block the note forever.
    const reaperAge = await ageOf(reaperPath);
    if (reaperAge !== null && isStale(reaperAge, staleMs))
      await unlink(reaperPath).catch(() => undefined);
    return false;
  }
}

/**
 * Removes the lock file when it is older than `staleMs`; true when the next attempt may go.
 *
 * Several contenders can judge the same file stale. If each simply deleted it by name, a slow one
 * would delete the fresh lock that a faster one had put in its place. So only one contender at a
 * time may remove a lock (`<lock>.reaper`, created with `wx`), and it looks at the file again
 * after taking that right: a lock that is fresh by then is left alone.
 * `beforeRemove` runs after the right is taken, before the second look (a seam for tests).
 */
export async function dropIfStale(
  lockPath: string,
  staleMs: number,
  beforeRemove?: () => Promise<void>,
): Promise<boolean> {
  const firstLook = await ageOf(lockPath);
  if (firstLook === null) return true;
  if (!isStale(firstLook, staleMs)) return false;

  const reaperPath = `${lockPath}${REAPER_SUFFIX}`;
  if (!(await acquireReaper(reaperPath, staleMs))) return false;
  try {
    await beforeRemove?.();
    const secondLook = await ageOf(lockPath);
    if (secondLook === null) return true;
    if (!isStale(secondLook, staleMs)) return false;
    await unlink(lockPath).catch((error) => {
      if (!isMissing(error)) throw error;
    });
    return true;
  } finally {
    await unlink(reaperPath).catch(() => undefined);
  }
}

/**
 * Runs `task` while holding `<path>.lock`, created exclusively (`wx`). Protects a
 * read-modify-write cycle against other processes; the lock is released in `finally`.
 */
export async function withFileLock<T>(
  path: string,
  task: () => Promise<T>,
  options: FileLockOptions = {},
): Promise<T> {
  const { timeoutMs = 2000, staleMs = 10_000, retryMs = 25 } = options;
  const lockPath = `${path}.lock`;
  // Tells this holder's lock file from one that another process put in its place later.
  const token = randomUUID();
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    try {
      const handle = await open(lockPath, 'wx');
      try {
        await handle.writeFile(JSON.stringify({ pid: process.pid, at: Date.now(), token }));
      } catch (writeError) {
        // A lock nobody holds would block the note until it goes stale.
        await unlink(lockPath).catch(() => undefined);
        throw writeError;
      } finally {
        await handle.close();
      }
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (await dropIfStale(lockPath, staleMs)) continue;
      if (Date.now() >= deadline) {
        throw new UkazkaError(
          'internal',
          `Note is locked by another process (${lockPath}); try again`,
        );
      }
      await sleep(retryMs);
    }
  }

  try {
    return await task();
  } finally {
    await releaseIfOwn(lockPath, token);
  }
}

/**
 * Removes the lock file only while it still carries `token`. A holder whose work outlived the
 * stale limit may find the lock taken over; deleting it by name would free someone else's lock.
 */
async function releaseIfOwn(lockPath: string, token: string): Promise<void> {
  try {
    const current = JSON.parse(await readFile(lockPath, 'utf8')) as { token?: unknown };
    if (current.token !== token) return;
  } catch {
    // Missing, unreadable or not ours to judge: nothing of ours is left to remove.
    return;
  }
  await unlink(lockPath).catch(() => undefined);
}
