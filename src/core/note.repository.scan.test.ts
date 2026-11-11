import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createNote, type Note } from '../shared';

// Counts reads of note files; everything else behaves as usual.
vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return { ...actual, readFile: vi.fn(actual.readFile) };
});

const { createNoteRepository } = await import('./note.repository');
const { validCreateInput } = await import('./note-input.fixture');

const AT = '2026-11-11T10:00:00.000Z';

describe('note repository: repeated scans', () => {
  let root: string;
  let warnings: string[];

  const open = () => createNoteRepository({ root, onWarning: (m) => warnings.push(m) });
  const add = (repo = open(), text = 'remark') =>
    repo.create((id) => createNote(id, validCreateInput({ text }), { at: AT }));
  const path = (id: number) =>
    join(root, '.ukazka', 'notes', `${String(id).padStart(4, '0')}.json`);
  /** Moves the file's modification time into the past, as it would be minutes after a write. */
  const age = (id: number, ms = 60_000) => {
    const when = new Date(Date.now() - ms);
    utimesSync(path(id), when, when);
  };
  const noteReads = () =>
    vi.mocked(readFile).mock.calls.filter(([file]) => String(file).endsWith('.json')).length;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-scan-'));
    warnings = [];
    vi.mocked(readFile).mockClear();
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('reads only the files that changed since the previous scan', async () => {
    const repo = open();
    await add(repo);
    await add(repo);
    age(1);
    age(2);
    await repo.list();
    vi.mocked(readFile).mockClear();

    await repo.list();
    expect(noteReads()).toBe(0);

    const changed = {
      ...JSON.parse(await readOnce(path(2))),
      updatedAt: '2026-11-11T11:00:00.000Z',
    };
    writeFileSync(path(2), `${JSON.stringify(changed, null, 2)}\n`);
    vi.mocked(readFile).mockClear();
    const listed = await repo.list();

    expect(noteReads()).toBe(1);
    expect(listed.find((note) => note.id === 2)?.updatedAt).toBe('2026-11-11T11:00:00.000Z');
  });

  async function readOnce(file: string): Promise<string> {
    const { readFile: real } =
      await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
    return real(file, 'utf8');
  }

  it('does not trust the cache for a file written moments ago, whatever its size', async () => {
    const repo = open();
    const note = await add(repo);
    await repo.list();
    vi.mocked(readFile).mockClear();
    // Same size, same second: only the content differs.
    const altered: Note = { ...note, status: 'done' };
    writeFileSync(path(1), `${JSON.stringify(altered, null, 2)}\n`);
    utimesSync(path(1), new Date(), new Date());

    const listed = await repo.list();

    expect(noteReads()).toBe(1);
    expect(listed[0]?.status).toBe('done');
  });

  it('forgets a note whose file was removed', async () => {
    const repo = open();
    await add(repo);
    age(1);
    await repo.list();
    rmSync(path(1));

    expect(await repo.list()).toEqual([]);
  });

  it('warns about a damaged file once and does not re-read it while it stays the same', async () => {
    const repo = open();
    await add(repo);
    writeFileSync(path(2), '{ broken');
    age(1);
    age(2);
    await repo.list();
    vi.mocked(readFile).mockClear();

    await repo.list();
    await repo.list();

    expect(noteReads()).toBe(0);
    expect(warnings.filter((message) => message.includes('0002.json'))).toHaveLength(1);
  });

  it('get() always reads the file, so an update never works from a stale copy', async () => {
    const repo = open();
    await add(repo);
    age(1);
    await repo.list();
    vi.mocked(readFile).mockClear();

    await repo.get(1);

    expect(noteReads()).toBe(1);
  });
});
