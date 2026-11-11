import { lstat, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ATTACHMENTS_DIR, NOTES_DIR, STORAGE_DIR, UkazkaError } from '../shared';

/** Absolute path of the storage directory of a project. */
export function storagePath(root: string, ...parts: string[]): string {
  return join(root, STORAGE_DIR, ...parts);
}

/**
 * Refuses a storage folder (`.ukazka`, `notes`, `attachments`) that is a symbolic link: reads and
 * writes would land wherever the link points, which a project checkout can set up on its own.
 */
export async function assertStorageNotLinked(root: string): Promise<void> {
  for (const path of [
    storagePath(root),
    storagePath(root, NOTES_DIR),
    storagePath(root, ATTACHMENTS_DIR),
  ]) {
    const info = await lstat(path).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
      throw error;
    });
    if (info?.isSymbolicLink()) {
      throw new UkazkaError(
        'forbidden',
        `${path} is a symbolic link; ukazka does not follow links in its storage. Remove the link or use --root for another project folder`,
      );
    }
  }
}

/**
 * Creates the storage directory and a .gitignore with "*" so the directory ignores itself.
 * An existing .gitignore is left alone.
 */
export async function ensureStorage(root: string): Promise<void> {
  await assertStorageNotLinked(root);
  await mkdir(storagePath(root), { recursive: true });
  await writeFile(storagePath(root, '.gitignore'), '*\n', { flag: 'wx' }).catch((error) => {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  });
}
