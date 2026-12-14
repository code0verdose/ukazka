import { type Stats } from 'node:fs';
/** Absolute path of the storage directory of a project. */
export declare function storagePath(root: string, ...parts: string[]): string;
/**
 * Refuses a storage folder (`.ukazka`, `notes`, `attachments`) that is a symbolic link: reads and
 * writes would land wherever the link points, which a project checkout can set up on its own.
 */
export declare function assertStorageNotLinked(root: string): Promise<void>;
/**
 * Creates the storage directory and a .gitignore with "*" so the directory ignores itself.
 * An existing .gitignore is left alone.
 */
export declare function ensureStorage(root: string): Promise<void>;
/** A file of the storage is a link or something other than a regular file. */
export declare class StorageLinkError extends Error {
    constructor(path: string);
}
/**
 * Stats a file of the storage without following links. Throws StorageLinkError for a link, a
 * folder or any other non-regular file; a missing file fails with the usual ENOENT.
 */
export declare function statStorageFile(path: string): Promise<Stats>;
/**
 * Reads a file of the storage, refusing to follow a link at the last step (O_NOFOLLOW), so a
 * file swapped for a link after `statStorageFile` is still not followed. Check with
 * `statStorageFile` first: opening a pipe would wait for a writer.
 */
export declare function readStorageFile(path: string): Promise<Buffer>;
