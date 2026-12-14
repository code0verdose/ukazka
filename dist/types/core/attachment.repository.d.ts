import { type Attachment, type Note } from '../shared';
import type { DecodedImage } from './attachment-decode.util';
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
export declare function nextAttachmentIndex(note: Note): number;
export declare function createAttachmentRepository(root: string, onWarning?: (message: string) => void): AttachmentRepository;
