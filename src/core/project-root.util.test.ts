import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findProjectRoot } from './project-root.util';

describe('findProjectRoot', () => {
  let base: string;

  beforeEach(() => {
    base = realpathSync(mkdtempSync(join(tmpdir(), 'ukazka-root-')));
  });

  afterEach(() => {
    rmSync(base, { recursive: true, force: true });
  });

  it('returns the nearest ancestor with a .git directory', () => {
    mkdirSync(join(base, '.git'));
    mkdirSync(join(base, 'apps', 'web'), { recursive: true });

    expect(findProjectRoot(join(base, 'apps', 'web'))).toBe(base);
  });

  it('treats a .git file (worktree) as a root marker', () => {
    writeFileSync(join(base, '.git'), 'gitdir: elsewhere');
    mkdirSync(join(base, 'src'));

    expect(findProjectRoot(join(base, 'src'))).toBe(base);
  });

  it('prefers a nearer existing storage over a farther .git', () => {
    mkdirSync(join(base, '.git'));
    mkdirSync(join(base, 'apps', 'web', '.ukazka', 'notes'), { recursive: true });
    mkdirSync(join(base, 'apps', 'web', 'src'));

    expect(findProjectRoot(join(base, 'apps', 'web', 'src'))).toBe(join(base, 'apps', 'web'));
  });

  it('ignores a storage directory without notes', () => {
    mkdirSync(join(base, '.git'));
    mkdirSync(join(base, 'apps', '.ukazka'), { recursive: true });

    expect(findProjectRoot(join(base, 'apps'))).toBe(base);
  });
});
