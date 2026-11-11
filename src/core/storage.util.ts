import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { STORAGE_DIR } from '../shared';

/** Absolute path of the storage directory of a project. */
export function storagePath(root: string, ...parts: string[]): string {
  return join(root, STORAGE_DIR, ...parts);
}

/**
 * Creates the storage directory and a .gitignore with "*" so the directory ignores itself.
 * An existing .gitignore is left alone.
 */
export async function ensureStorage(root: string): Promise<void> {
  await mkdir(storagePath(root), { recursive: true });
  await writeFile(storagePath(root, '.gitignore'), '*\n', { flag: 'wx' }).catch((error) => {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  });
}
