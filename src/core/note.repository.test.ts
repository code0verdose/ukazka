import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyAction, createNote, NoteNotFoundError } from '../shared';
import { createNoteRepository } from './note.repository';
import { validCreateInput } from './note-input.fixture';

const AT = '2026-11-11T10:00:00.000Z';

describe('note repository', () => {
  let root: string;
  let warnings: string[];

  const open = () => createNoteRepository({ root, onWarning: (m) => warnings.push(m) });
  const add = (repo = open(), text = 'remark') =>
    repo.create((id) => createNote(id, validCreateInput({ text }), { at: AT }));

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-repo-'));
    warnings = [];
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('lists nothing when the storage does not exist', async () => {
    expect(await open().list()).toEqual([]);
  });

  it('creates numbered files and the self-ignoring .gitignore', async () => {
    const first = await add();
    const second = await add();

    expect([first.id, second.id]).toEqual([1, 2]);
    expect(readdirSync(join(root, '.ukazka', 'notes')).sort()).toEqual(['0001.json', '0002.json']);
    expect(readFileSync(join(root, '.ukazka', '.gitignore'), 'utf8').trim()).toBe('*');
  });

  it('issues max + 1 even when numbers have gaps', async () => {
    await add();
    await add();
    rmSync(join(root, '.ukazka', 'notes', '0001.json'));

    expect((await add()).id).toBe(3);
  });

  it('keeps every note and never repeats an id under concurrent creation from two instances', async () => {
    const a = open();
    const b = open();
    const created = await Promise.all(
      Array.from({ length: 24 }, (_, i) => add(i % 2 ? a : b, `remark ${i}`)),
    );

    const ids = created.map((note) => note.id).sort((x, y) => x - y);
    expect(ids).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
    const listed = await open().list();
    expect(listed.map((note) => note.id)).toEqual(ids);
    expect(new Set(listed.map((note) => note.thread[0]?.text)).size).toBe(24);
  });

  it('removes the reserved slot when building the note fails', async () => {
    await expect(
      open().create(() => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(readdirSync(join(root, '.ukazka', 'notes'))).toEqual([]);
    expect((await add()).id).toBe(1);
  });

  it('skips broken and foreign files with a warning and still reads the rest', async () => {
    await add();
    const dir = join(root, '.ukazka', 'notes');
    writeFileSync(join(dir, '0002.json'), '{ not json');
    writeFileSync(join(dir, '0003.json'), JSON.stringify({ hello: 'world' }));
    writeFileSync(join(dir, '0004.json'), JSON.stringify({ ...(await add()), id: 99 }));
    writeFileSync(join(dir, 'readme.txt'), 'hi');

    const listed = await open().list();

    expect(listed.map((note) => note.id)).toEqual([1]);
    expect(warnings.some((w) => w.includes('0002.json'))).toBe(true);
    expect(warnings.some((w) => w.includes('0003.json'))).toBe(true);
    expect(warnings.some((w) => w.includes('0004.json'))).toBe(true);
  });

  it('does not repeat the same warning on every read', async () => {
    mkdirSync(join(root, '.ukazka', 'notes'), { recursive: true });
    writeFileSync(join(root, '.ukazka', 'notes', '0001.json'), '{ broken');
    const repo = open();

    await repo.list();
    await repo.list();

    expect(warnings).toHaveLength(1);
  });

  it('never reuses the number of a broken file', async () => {
    mkdirSync(join(root, '.ukazka', 'notes'), { recursive: true });
    writeFileSync(join(root, '.ukazka', 'notes', '0007.json'), '{ broken');

    expect((await add()).id).toBe(8);
  });

  it('gets one note and throws not found for a missing one', async () => {
    const note = await add();
    const repo = open();

    expect(await repo.get(note.id)).toEqual(note);
    await expect(repo.get(42)).rejects.toBeInstanceOf(NoteNotFoundError);
  });

  it('updates a note atomically and leaves no temporary files', async () => {
    const note = await add();
    const repo = open();

    const updated = await repo.update(note.id, (current) =>
      applyAction(current, { type: 'start' }, { at: AT, agent: 'claude' }),
    );

    expect(updated.status).toBe('in_progress');
    expect((await repo.get(note.id)).status).toBe('in_progress');
    expect(readdirSync(join(root, '.ukazka', 'notes'))).toEqual(['0001.json']);
  });

  it('does not lose updates made concurrently from the same process', async () => {
    const note = await add();
    const replyTexts = ['one', 'two', 'three', 'four', 'five'];

    await Promise.all(
      replyTexts.map((text) =>
        open().update(note.id, (current) =>
          applyAction(current, { type: 'reply', text }, { at: AT }),
        ),
      ),
    );

    const stored = await open().get(note.id);
    expect(
      stored.thread
        .map((m) => m.text)
        .slice(1)
        .sort(),
    ).toEqual([...replyTexts].sort());
  });

  it('leaves the stored note untouched when the update callback throws', async () => {
    const note = await add();
    const repo = open();

    await expect(
      repo.update(note.id, (current) => applyAction(current, { type: 'accept' }, { at: AT })),
    ).rejects.toThrow(/not allowed/);

    expect((await repo.get(note.id)).status).toBe('open');
  });

  it('rejects an update for a missing note', async () => {
    await expect(open().update(5, (n) => n)).rejects.toBeInstanceOf(NoteNotFoundError);
  });

  describe('cross-process lock', () => {
    const notesDir = () => join(root, '.ukazka', 'notes');
    const lockOf = (id: number) => join(notesDir(), `${String(id).padStart(4, '0')}.json.lock`);
    const openFast = () =>
      createNoteRepository({
        root,
        onWarning: (m) => warnings.push(m),
        lock: { timeoutMs: 300, retryMs: 10, staleMs: 10_000 },
      });

    it('waits while the lock is held and applies the update after it is released', async () => {
      const note = await add();
      writeFileSync(lockOf(note.id), '{}');
      setTimeout(() => rmSync(lockOf(note.id)), 100);

      const updated = await openFast().update(note.id, (current) =>
        applyAction(current, { type: 'start' }, { at: AT, agent: 'claude' }),
      );

      expect(updated.status).toBe('in_progress');
    });

    it('takes over a stale lock', async () => {
      const note = await add();
      writeFileSync(lockOf(note.id), '{}');
      const old = new Date(Date.now() - 60_000);
      utimesSync(lockOf(note.id), old, old);

      const updated = await openFast().update(note.id, (current) =>
        applyAction(current, { type: 'start' }, { at: AT, agent: 'claude' }),
      );

      expect(updated.status).toBe('in_progress');
    });

    it('leaves no lock file after success or after an error in the callback', async () => {
      const note = await add();
      const repo = openFast();

      await repo.update(note.id, (current) =>
        applyAction(current, { type: 'start' }, { at: AT, agent: 'claude' }),
      );
      expect(existsSync(lockOf(note.id))).toBe(false);

      await expect(
        repo.update(note.id, () => {
          throw new Error('boom');
        }),
      ).rejects.toThrow('boom');
      expect(existsSync(lockOf(note.id))).toBe(false);
      expect(readdirSync(notesDir())).toEqual(['0001.json']);
    });

    it('fails with a clear error when the lock stays busy past the limit', async () => {
      const note = await add();
      writeFileSync(lockOf(note.id), '{}');

      await expect(openFast().update(note.id, (n) => n)).rejects.toThrow(/locked/);
      expect(existsSync(lockOf(note.id))).toBe(true);
    });

    it('does not list lock files and does not warn about them', async () => {
      const note = await add();
      writeFileSync(lockOf(note.id), '{ not json');
      writeFileSync(join(notesDir(), '0009.json.lock'), '');

      const listed = await open().list();

      expect(listed.map((n) => n.id)).toEqual([note.id]);
      expect(warnings).toEqual([]);
    });

    it('does not lose updates made by two repository instances at once', async () => {
      const note = await add();
      const texts = ['a', 'b', 'c', 'd', 'e', 'f'];

      await Promise.all(
        texts.map((text, i) =>
          (i % 2 ? open() : openFast()).update(note.id, (current) =>
            applyAction(current, { type: 'reply', text }, { at: AT }),
          ),
        ),
      );

      const stored = await open().get(note.id);
      expect(stored.thread.length).toBe(1 + texts.length);
    });
  });
});
