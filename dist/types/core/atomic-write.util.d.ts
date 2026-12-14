/** Writes via a temporary file next to the target and renames it into place. */
export declare function writeFileAtomic(path: string, data: string | Uint8Array): Promise<void>;
