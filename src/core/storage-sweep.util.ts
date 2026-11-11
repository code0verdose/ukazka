import { readdir, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { ATTACHMENTS_DIR, NOTES_DIR } from '../shared';
import { REAPER_SUFFIX } from './note-lock.util';
import { storagePath } from './storage.util';

/** Leftovers younger than this may belong to a write that is still going on. */
export const STALE_LEFTOVER_MS = 60_000;

const RESERVATION = /^\d+\.json$/;

/** Anything a crashed write leaves: a half-written temporary file or a dead reaper file. */
const isTemporary = (name: string) => name.endsWith('.tmp') || name.endsWith(REAPER_SUFFIX);

async function sweepDir(
  dir: string,
  removable: (name: string, size: number) => boolean,
): Promise<number> {
  const names = await readdir(dir).catch(() => [] as string[]);
  let removed = 0;
  for (const name of names) {
    const path = join(dir, name);
    const info = await stat(path).catch(() => null);
    if (!info?.isFile() || Date.now() - info.mtimeMs <= STALE_LEFTOVER_MS) continue;
    if (!removable(name, info.size)) continue;
    await unlink(path).then(
      () => {
        removed += 1;
      },
      () => undefined,
    );
  }
  return removed;
}

/**
 * Removes what failed writes leave behind, once it is old enough to be sure nobody is writing:
 * empty note files (a reservation whose write never came), `*.tmp` files and `*.reaper` files.
 * Returns how many files were removed.
 */
export async function sweepStorage(root: string): Promise<number> {
  const inNotes = await sweepDir(
    storagePath(root, NOTES_DIR),
    (name, size) => isTemporary(name) || (RESERVATION.test(name) && size === 0),
  );
  const inAttachments = await sweepDir(storagePath(root, ATTACHMENTS_DIR), isTemporary);
  return inNotes + inAttachments;
}
