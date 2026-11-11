import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { dropIfStale, withFileLock } from './note-lock.util';

describe('withFileLock', () => {
  let dir: string;
  let target: string;
  let lock: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'ukazka-lock-'));
    target = join(dir, '0001.json');
    lock = `${target}.lock`;
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('holds a lock file with pid and time while running and removes it after', async () => {
    let inside: { pid: number; at: number } | null = null;

    const result = await withFileLock(target, async () => {
      inside = JSON.parse(readFileSync(lock, 'utf8'));
      return 'done';
    });

    expect(result).toBe('done');
    expect(inside).toMatchObject({ pid: process.pid });
    expect(typeof (inside as unknown as { at: number }).at).toBe('number');
    expect(existsSync(lock)).toBe(false);
  });

  it('removes the lock file when the callback throws', async () => {
    await expect(
      withFileLock(target, async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(existsSync(lock)).toBe(false);
  });

  it('waits while the lock is held and proceeds once it is released', async () => {
    writeFileSync(lock, '{}');
    setTimeout(() => rmSync(lock), 150);
    const started = Date.now();

    await withFileLock(target, async () => undefined, { timeoutMs: 2000, retryMs: 10 });

    expect(Date.now() - started).toBeGreaterThanOrEqual(100);
    expect(existsSync(lock)).toBe(false);
  });

  it('takes over a stale lock', async () => {
    writeFileSync(lock, '{}');
    const old = new Date(Date.now() - 20_000);
    utimesSync(lock, old, old);

    const result = await withFileLock(target, async () => 'ok', { staleMs: 10_000 });

    expect(result).toBe('ok');
    expect(existsSync(lock)).toBe(false);
  });

  it('takes over a lock whose modification time lies in the future', async () => {
    writeFileSync(lock, '{}');
    const future = new Date(Date.now() + 3_600_000);
    utimesSync(lock, future, future);

    const result = await withFileLock(target, async () => 'ok', {
      staleMs: 10_000,
      timeoutMs: 1000,
      retryMs: 5,
    });

    expect(result).toBe('ok');
    expect(existsSync(lock)).toBe(false);
  });

  it('removes a reaper file dated in the future so an abandoned lock can be taken over', async () => {
    writeFileSync(lock, '{}');
    writeFileSync(`${lock}.reaper`, '');
    const old = new Date(Date.now() - 20_000);
    utimesSync(lock, old, old);
    const future = new Date(Date.now() + 3_600_000);
    utimesSync(`${lock}.reaper`, future, future);

    const result = await withFileLock(target, async () => 'ok', {
      staleMs: 10_000,
      timeoutMs: 1000,
      retryMs: 5,
    });

    expect(result).toBe('ok');
    expect(readdirSync(dir)).toEqual([]);
  });

  it('leaves alone a lock that is no longer its own when the work ends', async () => {
    // The work ran longer than the stale limit, so another process took the lock over.
    const foreign = JSON.stringify({ pid: 1, at: 1, token: 'someone else' });

    await withFileLock(target, async () => {
      rmSync(lock);
      writeFileSync(lock, foreign);
    });

    expect(readFileSync(lock, 'utf8')).toBe(foreign);
  });

  it('puts an owner token into the lock file and still removes its own lock', async () => {
    let token: unknown;

    await withFileLock(target, async () => {
      token = JSON.parse(readFileSync(lock, 'utf8')).token;
    });

    expect(typeof token).toBe('string');
    expect((token as string).length).toBeGreaterThan(8);
    expect(existsSync(lock)).toBe(false);
  });

  describe('dropIfStale', () => {
    const makeStale = () => {
      writeFileSync(lock, JSON.stringify({ owner: 'dead' }));
      const old = new Date(Date.now() - 20_000);
      utimesSync(lock, old, old);
    };

    it('removes a stale lock and reports that the next attempt may go', async () => {
      makeStale();

      expect(await dropIfStale(lock, 10_000)).toBe(true);
      expect(readdirSync(dir)).toEqual([]);
    });

    it('keeps a fresh lock', async () => {
      writeFileSync(lock, '{}');

      expect(await dropIfStale(lock, 10_000)).toBe(false);
      expect(existsSync(lock)).toBe(true);
    });

    it('does not remove the fresh lock a faster contender put in place of the stale one', async () => {
      // This contender has already judged the file stale when the other one swaps it for its own.
      makeStale();
      const swap = async () => {
        rmSync(lock);
        writeFileSync(lock, JSON.stringify({ owner: 'fast contender' }));
      };

      const result = await dropIfStale(lock, 10_000, swap);

      expect(result).toBe(false);
      expect(JSON.parse(readFileSync(lock, 'utf8'))).toEqual({ owner: 'fast contender' });
      expect(readdirSync(dir)).toEqual(['0001.json.lock']);
    });

    it('treats a lock that vanished meanwhile as free', async () => {
      makeStale();

      expect(await dropIfStale(lock, 10_000, async () => rmSync(lock))).toBe(true);
    });
  });

  it('keeps contenders for a stale lock out of each other critical sections', async () => {
    for (let round = 0; round < 5; round += 1) {
      writeFileSync(lock, '{}');
      const old = new Date(Date.now() - 20_000);
      utimesSync(lock, old, old);
      let inside = 0;
      let peak = 0;

      await Promise.all(
        Array.from({ length: 12 }, () =>
          withFileLock(
            target,
            async () => {
              inside += 1;
              peak = Math.max(peak, inside);
              await new Promise((resolve) => setTimeout(resolve, 5));
              inside -= 1;
            },
            { staleMs: 10_000, timeoutMs: 5000, retryMs: 2 },
          ),
        ),
      );

      expect(peak).toBe(1);
    }
    expect(existsSync(lock)).toBe(false);
  });

  it('leaves no renamed stale files behind after a takeover', async () => {
    writeFileSync(lock, '{}');
    const old = new Date(Date.now() - 20_000);
    utimesSync(lock, old, old);

    await withFileLock(target, async () => undefined, { staleMs: 10_000 });

    expect(readdirSync(dir)).toEqual([]);
  });

  it('fails with a clear error after the wait limit and keeps the foreign lock', async () => {
    writeFileSync(lock, '{}');

    await expect(
      withFileLock(target, async () => 'never', { timeoutMs: 100, retryMs: 10 }),
    ).rejects.toThrow(/locked by another process/);

    expect(existsSync(lock)).toBe(true);
  });
});
