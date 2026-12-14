import { type Note } from '../shared';
import { type FileLockOptions } from './note-lock.util';
export interface NoteRepositoryOptions {
    root: string;
    /** Receives a message for every unreadable file; each problem is reported once. */
    onWarning?: (message: string) => void;
    /** Cross-process lock tuning; the defaults suit production, tests shorten them. */
    lock?: FileLockOptions;
    /** Most notes the storage may hold; creating more fails. Default SERVER_LIMITS.notes. */
    maxNotes?: number;
}
export interface NoteRepository {
    /** All readable notes, ascending by id. Broken files are skipped with a warning. */
    list(): Promise<Note[]>;
    /** Throws NoteNotFoundError when there is no such note. */
    get(id: number): Promise<Note>;
    /**
     * Reserves the next free id (max + 1) and stores the note produced by `build`.
     * The reservation is released if `build` throws.
     */
    create(build: (id: number) => Note | Promise<Note>): Promise<Note>;
    /** Reads the note, applies `change` and writes the result; updates of one note are serialised. */
    update(id: number, change: (note: Note) => Note | Promise<Note>): Promise<Note>;
}
export declare function createNoteRepository(options: NoteRepositoryOptions): NoteRepository;
