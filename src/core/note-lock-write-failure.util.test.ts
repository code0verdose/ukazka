import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Every file handle opened through this module fails to write, as on a full disk.
vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return {
    ...actual,
    open: vi.fn(async (...args: Parameters<typeof actual.open>) => {
      const handle = await actual.open(...args);
      handle.writeFile = vi.fn(async () => {
        throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' });
      });
      return handle;
    }),
  };
});

const { withFileLock } = await import('./note-lock.util');

describe('withFileLock when the lock file cannot be written', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'ukazka-lock-fail-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('removes the half-made lock file and reports the failure', async () => {
    const target = join(dir, '0001.json');
    let ran = false;

    await expect(
      withFileLock(target, async () => {
        ran = true;
      }),
    ).rejects.toThrow(/ENOSPC/);

    expect(ran).toBe(false);
    expect(existsSync(`${target}.lock`)).toBe(false);
    expect(readdirSync(dir)).toEqual([]);
  });
});
