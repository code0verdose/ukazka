import { existsSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { withFileLock } from './note-lock.util';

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

  it('fails with a clear error after the wait limit and keeps the foreign lock', async () => {
    writeFileSync(lock, '{}');

    await expect(
      withFileLock(target, async () => 'never', { timeoutMs: 100, retryMs: 10 }),
    ).rejects.toThrow(/locked by another process/);

    expect(existsSync(lock)).toBe(true);
  });
});
