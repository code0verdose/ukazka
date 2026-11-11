import { mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { ATTACHMENT_FILE_PATTERN, ATTACHMENTS_DIR, type Attachment, type Note } from '../shared';
import { writeFileAtomic } from './atomic-write.util';
import type { DecodedImage } from './attachment-decode.util';
import {
  ensureStorage,
  readStorageFile,
  StorageLinkError,
  statStorageFile,
  storagePath,
} from './storage.util';

export interface AttachmentRepository {
  /** Saves images as "<note id>-<n>.<ext>", numbering from `startIndex`. */
  save(noteId: number, startIndex: number, images: readonly DecodedImage[]): Promise<Attachment[]>;
  /** Deletes files by name; missing files are ignored. */
  remove(files: readonly string[]): Promise<void>;
  isValidName(file: string): boolean;
  /**
   * Bytes of a stored file, or null when it is missing or is not a regular file (a link to a
   * foreign file is refused, with one warning per file name).
   */
  read(file: string): Promise<Buffer | null>;
  /** Absolute path of a generated file name. Throws for any other name. */
  pathOf(file: string): string;
}

/** Number for the next attachment of the note: continues across all its messages. */
export function nextAttachmentIndex(note: Note): number {
  let max = 0;
  for (const message of note.thread) {
    for (const attachment of message.attachments ?? []) {
      const match = /^\d+-(\d+)\./.exec(attachment.file);
      if (match?.[1]) max = Math.max(max, Number(match[1]));
    }
  }
  return max + 1;
}

export function createAttachmentRepository(
  root: string,
  onWarning?: (message: string) => void,
): AttachmentRepository {
  const refused = new Set<string>();
  const dir = storagePath(root, ATTACHMENTS_DIR);

  const isValidName = (file: string) => ATTACHMENT_FILE_PATTERN.test(file);
  const pathOf = (file: string) => {
    if (!isValidName(file)) throw new Error(`Invalid attachment name: ${file}`);
    return join(dir, file);
  };

  async function read(file: string): Promise<Buffer | null> {
    const path = pathOf(file);
    try {
      await statStorageFile(path);
      return await readStorageFile(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      if (!(error instanceof StorageLinkError)) throw error;
      if (!refused.has(file)) {
        refused.add(file);
        onWarning?.(`refusing ${file}: symlink`);
      }
      return null;
    }
  }

  async function remove(files: readonly string[]): Promise<void> {
    await Promise.all(
      files.filter(isValidName).map((file) => unlink(pathOf(file)).catch(() => undefined)),
    );
  }

  async function save(
    noteId: number,
    startIndex: number,
    images: readonly DecodedImage[],
  ): Promise<Attachment[]> {
    if (images.length === 0) return [];
    await ensureStorage(root);
    await mkdir(dir, { recursive: true });
    const saved: Attachment[] = images.map((image, offset) => ({
      file: `${noteId}-${startIndex + offset}.${image.ext}`,
      mime: image.mime,
      bytes: image.bytes.length,
    }));
    try {
      await Promise.all(
        saved.map((attachment, index) =>
          writeFileAtomic(pathOf(attachment.file), images[index]?.bytes ?? Buffer.alloc(0)),
        ),
      );
    } catch (error) {
      await remove(saved.map((attachment) => attachment.file));
      throw error;
    }
    return saved;
  }

  return { save, remove, read, isValidName, pathOf };
}
