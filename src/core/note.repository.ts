import { mkdir, open, readdir, readFile, stat, unlink } from 'node:fs/promises';
import { NOTES_DIR, type Note, NoteNotFoundError, type NoteStatus, UkazkaError } from '../shared';
import { writeFileAtomic } from './atomic-write.util';
import { type FileLockOptions, withFileLock } from './note-lock.util';
import { ensureStorage, storagePath } from './storage.util';

export interface NoteRepositoryOptions {
  root: string;
  /** Receives a message for every unreadable file; each problem is reported once. */
  onWarning?: (message: string) => void;
  /** Cross-process lock tuning; the defaults suit production, tests shorten them. */
  lock?: FileLockOptions;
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
const STATUSES: readonly NoteStatus[] = [
  'open',
  'in_progress',
  'question',
  'review',
  'done',
  'dismissed',
];

/** In-process queue per file: concurrent updates of one note run one after another. */
const queues = new Map<string, Promise<unknown>>();

function fileName(id: number): string {
  return `${String(id).padStart(4, '0')}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Cheap structural check: enough to trust the file as a note of this tool. */
function parseNote(text: string, expectedId: number): Note {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value)) throw new Error('not an object');
  if (value.id !== expectedId) throw new Error(`id does not match the file name`);
  if (!STATUSES.includes(value.status as NoteStatus)) throw new Error('unknown status');
  if (!Array.isArray(value.thread) || value.thread.length === 0) throw new Error('empty thread');
  if (!isRecord(value.anchor) || !isRecord(value.page) || !isRecord(value.viewport)) {
    throw new Error('missing page, viewport or anchor');
  }
  return value as unknown as Note;
}

export function createNoteRepository(options: NoteRepositoryOptions): NoteRepository {
  const { root } = options;
  const dir = storagePath(root, NOTES_DIR);
  const reported = new Set<string>();
  const warn =
    options.onWarning ?? ((message: string) => process.stderr.write(`ukazka: ${message}\n`));
  const pathOf = (id: number) => storagePath(root, NOTES_DIR, fileName(id));

  async function names(): Promise<Array<{ id: number; name: string }>> {
    const entries = await readdir(dir).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [] as string[];
      throw error;
    });
    return entries.flatMap((name) => {
      const match = FILE_PATTERN.exec(name);
      return match?.[1] ? [{ id: Number(match[1]), name }] : [];
    });
  }

  async function readOne(id: number, name: string): Promise<Note | null> {
    const path = storagePath(root, NOTES_DIR, name);
    let text: string;
    let signature: string;
    try {
      const [content, info] = await Promise.all([readFile(path, 'utf8'), stat(path)]);
      text = content;
      signature = `${name}:${info.mtimeMs}:${info.size}`;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
    // An empty file is a slot reserved by create(); it is not a problem.
    if (text.length === 0) return null;
    try {
      return parseNote(text, id);
    } catch (error) {
      if (!reported.has(signature)) {
        reported.add(signature);
        warn(`skipping ${name}: ${(error as Error).message}`);
      }
      return null;
    }
  }

  async function list(): Promise<Note[]> {
    const found = await names();
    const notes = await Promise.all(found.map(({ id, name }) => readOne(id, name)));
    return notes.filter((note): note is Note => note !== null).sort((a, b) => a.id - b.id);
  }

  async function get(id: number): Promise<Note> {
    const note = await readOne(id, fileName(id));
    if (!note) throw new NoteNotFoundError(id);
    return note;
  }

  async function create(build: (id: number) => Note | Promise<Note>): Promise<Note> {
    await ensureStorage(root);
    await mkdir(dir, { recursive: true });
    const existing = await names();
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
