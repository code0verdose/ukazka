import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { NOTES_DIR, STORAGE_DIR } from '../shared';

/**
 * Project root: the nearest directory, from `startDir` upwards, that holds either
 * an existing notes storage or a `.git` entry (a directory, or a file in a worktree).
 * Falls back to `startDir` itself.
 */
export function findProjectRoot(startDir: string): string {
  const start = resolve(startDir);
  let dir = start;
  for (;;) {
    if (existsSync(join(dir, STORAGE_DIR, NOTES_DIR)) || existsSync(join(dir, '.git'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return start;
    dir = parent;
  }
}
