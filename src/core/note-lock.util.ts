import { open, stat, unlink } from 'node:fs/promises';
import { UkazkaError } from '../shared';

export interface FileLockOptions {
  /** Total time to wait for a busy lock. Default 2000. */
  timeoutMs?: number;
  /** A lock file older than this is considered abandoned and is taken over. Default 10000. */
  staleMs?: number;
  /** Pause between attempts. Default 25. */
  retryMs?: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Removes the lock file when it is older than `staleMs`; true when the next attempt may go. */
async function dropIfStale(lockPath: string, staleMs: number): Promise<boolean> {
  try {
    const info = await stat(lockPath);
    if (Date.now() - info.mtimeMs <= staleMs) return false;
    await unlink(lockPath);
    return true;
  } catch (error) {
    // Vanished meanwhile: the holder finished, so the next attempt may succeed.
    return (error as NodeJS.ErrnoException).code === 'ENOENT';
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
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    try {
      const handle = await open(lockPath, 'wx');
      try {
        await handle.writeFile(JSON.stringify({ pid: process.pid, at: Date.now() }));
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
    await unlink(lockPath).catch(() => undefined);
  }
}
