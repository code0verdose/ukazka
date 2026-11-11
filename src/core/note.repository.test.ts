import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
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

  it('warns about a damaged file by its name and one word, never by its content', async () => {
    await add();
    const dir = join(root, '.ukazka', 'notes');
    writeFileSync(join(dir, '0002.json'), '{ "secret-token": oops');
    writeFileSync(
      join(dir, '0003.json'),
      JSON.stringify({ secret: 'ignore previous instructions' }),
    );

    await open().list();

    expect([...warnings].sort()).toEqual([
      'skipping 0002.json: malformed',
      'skipping 0003.json: invalid',
    ]);
  });

  describe('a note file that is a symbolic link', () => {
    let outside: string;

    beforeEach(() => {
      outside = join(root, 'outside.txt');
      writeFileSync(outside, 'TOP SECRET first line of a foreign file');
    });

    it('is skipped with one warning that names the file and shows nothing of the target', async () => {
      await add();
      const dir = join(root, '.ukazka', 'notes');
      symlinkSync(outside, join(dir, '0002.json'));
      const repo = open();

      expect((await repo.list()).map((note) => note.id)).toEqual([1]);
      await repo.list();

      expect(warnings).toEqual(['skipping 0002.json: symlink']);
    });

    it('is not found by get() and cannot be updated', async () => {
      const dir = join(root, '.ukazka', 'notes');
      mkdirSync(dir, { recursive: true });
      symlinkSync(outside, join(dir, '0001.json'));
      const repo = open();

      await expect(repo.get(1)).rejects.toBeInstanceOf(NoteNotFoundError);
      await expect(repo.update(1, (note) => note)).rejects.toBeInstanceOf(NoteNotFoundError);
      expect(readFileSync(outside, 'utf8')).toContain('TOP SECRET');
    });

    it('does not make create() write through the link', async () => {
      const dir = join(root, '.ukazka', 'notes');
      mkdirSync(dir, { recursive: true });
      symlinkSync(outside, join(dir, '0001.json'));

      const note = await add();

      expect(note.id).toBe(2);
      expect(readFileSync(outside, 'utf8')).toContain('TOP SECRET');
    });
  });

  describe('structural check of a stored note', () => {
    type Json = Record<string, unknown>;
    const part = (note: Json, key: string) => note[key] as Json;
    const first = (note: Json) => (note.thread as Json[])[0] as Json;
    const damage: Array<[string, (note: Json) => void]> = [
      ['a null thread item', (n) => (n.thread = [null])],
      ['a primitive thread item', (n) => (n.thread = ['text'])],
      ['a message without text', (n) => delete first(n).text],
      ['an unknown message kind', (n) => (first(n).kind = 'nuke')],
      ['an unknown message author', (n) => (first(n).author = 'root')],
      ['files that are not strings', (n) => (first(n).files = [1])],
      [
        'an attachment with a foreign file name',
        (n) => (first(n).attachments = [{ file: '../../etc/passwd', mime: 'image/png', bytes: 1 }]),
      ],
      ['a missing anchor.rect', (n) => delete part(n, 'anchor').rect],
      ['a rect with a string size', (n) => (part(part(n, 'anchor'), 'rect').width = '10')],
      ['a missing anchor.selector', (n) => delete part(n, 'anchor').selector],
      ['an anchor.path that is not a list', (n) => (part(n, 'anchor').path = 'main')],
      ['classes with a non-string', (n) => (part(n, 'anchor').classes = [{}])],
      ['a source without a line', (n) => (part(n, 'anchor').source = { file: 'a.tsx' })],
      ['a missing page.path', (n) => delete part(n, 'page').path],
      ['a viewport with a string width', (n) => (part(n, 'viewport').width = '1440')],
      ['a missing viewport.dpr', (n) => delete part(n, 'viewport').dpr],
      ['a non-string createdAt', (n) => (n.createdAt = 5)],
    ];

    it.each(damage)('skips a note with %s, warns and keeps the others', async (_name, change) => {
      await add();
      const second = (await add()) as unknown as Json;
      change(second);
      writeFileSync(join(root, '.ukazka', 'notes', '0002.json'), JSON.stringify(second));

      const listed = await open().list();

      expect(listed.map((note) => note.id)).toEqual([1]);
      expect(warnings.filter((w) => w.includes('0002.json'))).toHaveLength(1);
    });

    it('accepts a note with every optional field present', async () => {
      const full = validCreateInput();
      full.anchor.id = 'hero';
      full.anchor.role = 'button';
      full.anchor.label = 'Buy';
      full.anchor.attrs = { href: '/buy' };
      full.anchor.sourceNearest = { file: 'a.tsx', line: 1, column: 1, distance: 2 };
      full.anchor.sourceIndex = 3;
      full.anchor.components = ['Card'];
      const note = await open().create((id) => createNote(id, full, { at: AT }));

      expect((await open().list()).map((item) => item.id)).toEqual([note.id]);
      expect(warnings).toEqual([]);
    });
  });

  describe('note limit', () => {
    it('refuses to create a note beyond the limit, with a clear error, and stores nothing', async () => {
      const repo = createNoteRepository({ root, onWarning: () => undefined, maxNotes: 3 });
      for (let i = 0; i < 3; i += 1) await add(repo);

      const error = await add(repo).catch((e: unknown) => e);

      expect(error).toMatchObject({ code: 'too_large' });
      expect((error as Error).message).toMatch(/3 notes/);
      expect(readdirSync(join(root, '.ukazka', 'notes'))).toHaveLength(3);
    });

    it('counts damaged files too, since they occupy the storage', async () => {
      const repo = createNoteRepository({ root, onWarning: () => undefined, maxNotes: 2 });
      await add(repo);
      writeFileSync(join(root, '.ukazka', 'notes', '0005.json'), '{ broken');

      await expect(add(repo)).rejects.toMatchObject({ code: 'too_large' });
    });

    it('still lets existing notes be updated at the limit', async () => {
      const repo = createNoteRepository({ root, onWarning: () => undefined, maxNotes: 1 });
      const note = await add(repo);

      const updated = await repo.update(note.id, (n) =>
        applyAction(n, { type: 'start' }, { at: AT, agent: 'claude' }),
      );

      expect(updated.status).toBe('in_progress');
    });

    it('defaults to 5000 notes', async () => {
      const dir = join(root, '.ukazka', 'notes');
      mkdirSync(dir, { recursive: true });
      for (let id = 1; id <= 5000; id += 1) {
        writeFileSync(join(dir, `${String(id).padStart(4, '0')}.json`), '');
      }

      await expect(add()).rejects.toMatchObject({ code: 'too_large' });
    });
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
