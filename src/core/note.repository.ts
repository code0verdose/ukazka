import { mkdir, open, readdir, unlink } from 'node:fs/promises';
import { NOTES_DIR, type Note, NoteNotFoundError, SERVER_LIMITS, UkazkaError } from '../shared';
import { writeFileAtomic } from './atomic-write.util';
import { type FileLockOptions, withFileLock } from './note-lock.util';
import { assertNoteShape } from './note-shape.util';
import {
  assertStorageNotLinked,
  ensureStorage,
  readStorageFile,
  StorageLinkError,
  statStorageFile,
  storagePath,
} from './storage.util';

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

const FILE_PATTERN = /^(\d+)\.json$/;
/** A file must have been quiet this long before an unchanged signature is believed. */
const TRUSTED_AFTER_MS = 2000;

/** In-process queue per file: concurrent updates of one note run one after another. */
const queues = new Map<string, Promise<unknown>>();

function fileName(id: number): string {
  return `${String(id).padStart(4, '0')}.json`;
}

/** Why a stored file was rejected, as one word: warnings must not quote what the file holds. */
type Reason = 'malformed' | 'invalid';

function parseNote(text: string, expectedId: number): Note | Reason {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return 'malformed';
  }
  try {
    return assertNoteShape(json, expectedId);
  } catch {
    return 'invalid';
  }
}

export function createNoteRepository(options: NoteRepositoryOptions): NoteRepository {
  const { root } = options;
  const dir = storagePath(root, NOTES_DIR);
  const reported = new Set<string>();
  const warn =
    options.onWarning ?? ((message: string) => process.stderr.write(`ukazka: ${message}\n`));
  const pathOf = (id: number) => storagePath(root, NOTES_DIR, fileName(id));

  async function names(): Promise<Array<{ id: number; name: string }>> {
    await assertStorageNotLinked(root);
    const entries = await readdir(dir).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [] as string[];
      throw error;
    });
    return entries.flatMap((name) => {
      const match = FILE_PATTERN.exec(name);
      return match?.[1] ? [{ id: Number(match[1]), name }] : [];
    });
  }

  /**
   * Result of the last read per file. A file that looks the same (modification time, size,
   * inode) is not read again by `list`, which the dev server runs every couple of seconds.
   */
  const scanned = new Map<number, { signature: string; note: Note | null }>();

  async function readOne(id: number, name: string, useCache = false): Promise<Note | null> {
    const path = storagePath(root, NOTES_DIR, name);
    let text: string;
    let signature: string;
    try {
      const info = await statStorageFile(path);
      signature = `${name}:${info.mtimeMs}:${info.size}:${info.ino}`;
      const cached = scanned.get(id);
      // A file changed within the clock granularity of the last scan could keep its signature.
      const settled = Date.now() - info.mtimeMs > TRUSTED_AFTER_MS;
      if (useCache && settled && cached?.signature === signature) return cached.note;
      text = (await readStorageFile(path)).toString('utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        scanned.delete(id);
        return null;
      }
      if (error instanceof StorageLinkError) {
        scanned.delete(id);
        reportOnce(`${name}:link`, `skipping ${name}: symlink`);
        return null;
      }
      throw error;
    }
    const note = parseStored(text, id, name, signature);
    scanned.set(id, { signature, note });
    return note;
  }

  /** An empty file is a slot reserved by create(); a damaged one is reported once. */
  function parseStored(text: string, id: number, name: string, signature: string): Note | null {
    if (text.length === 0) return null;
    const parsed = parseNote(text, id);
    if (typeof parsed !== 'string') return parsed;
    reportOnce(signature, `skipping ${name}: ${parsed}`);
    return null;
  }

  function reportOnce(key: string, message: string): void {
    if (reported.has(key)) return;
    reported.add(key);
    warn(message);
  }

  async function list(): Promise<Note[]> {
    const found = await names();
    const notes = await Promise.all(found.map(({ id, name }) => readOne(id, name, true)));
    const present = new Set(found.map(({ id }) => id));
    for (const id of scanned.keys()) if (!present.has(id)) scanned.delete(id);
    return notes.filter((note): note is Note => note !== null).sort((a, b) => a.id - b.id);
  }

  async function get(id: number): Promise<Note> {
    await assertStorageNotLinked(root);
    const note = await readOne(id, fileName(id));
    if (!note) throw new NoteNotFoundError(id);
    return note;
  }

  async function create(build: (id: number) => Note | Promise<Note>): Promise<Note> {
    await ensureStorage(root);
    await mkdir(dir, { recursive: true });
    const existing = await names();
    const maxNotes = options.maxNotes ?? SERVER_LIMITS.notes;
    if (existing.length >= maxNotes) {
      throw new UkazkaError(
        'too_large',
        `The storage already holds ${maxNotes} notes, which is the limit; remove old files from .ukazka/notes first`,
      );
    }
    let id = existing.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    for (;;) {
      try {
        const handle = await open(pathOf(id), 'wx');
        await handle.close();
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        id += 1;
      }
    }
    try {
      const note = await build(id);
      if (note.id !== id) throw new Error(`Built note has id ${note.id}, expected ${id}`);
      await writeFileAtomic(pathOf(id), `${JSON.stringify(note, null, 2)}\n`);
      return note;
    } catch (error) {
      await unlink(pathOf(id)).catch(() => undefined);
      throw error;
    }
  }

  async function update(id: number, change: (note: Note) => Note | Promise<Note>): Promise<Note> {
    const path = pathOf(id);
    const locked = async (): Promise<Note> => {
      const current = await get(id);
      const next = await change(current);
      if (next.id !== id) throw new UkazkaError('internal', 'Update must keep the note id');
      await writeFileAtomic(path, `${JSON.stringify(next, null, 2)}\n`);
      return next;
    };
    // Other processes (the CLI and the dev server) are kept out by NNNN.json.lock for the whole
    // read, apply, write cycle; a missing note is reported before any lock file appears.
    const run = async (): Promise<Note> => {
      await get(id);
      return withFileLock(path, locked, options.lock);
    };
    const previous = queues.get(path) ?? Promise.resolve();
    const result = previous.then(run, run);
    const tail = result.catch(() => undefined);
    queues.set(path, tail);
    try {
      return await result;
    } finally {
      if (queues.get(path) === tail) queues.delete(path);
    }
  }

  return { list, get, create, update };
}
