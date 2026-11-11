import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createNote } from '../shared';
import { createAttachmentRepository } from './attachment.repository';
import { createNoteRepository } from './note.repository';
import { validCreateInput } from './note-input.fixture';
import {
  assertStorageNotLinked,
  ensureStorage,
  readStorageFile,
  StorageLinkError,
  statStorageFile,
} from './storage.util';

describe('storage that is a symbolic link', () => {
  let root: string;
  let elsewhere: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-link-root-'));
    elsewhere = mkdtempSync(join(tmpdir(), 'ukazka-link-target-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
    rmSync(elsewhere, { recursive: true, force: true });
  });

  const linkStorage = () => symlinkSync(elsewhere, join(root, '.ukazka'));

  it('passes when nothing exists yet and when the folders are real', async () => {
    await expect(assertStorageNotLinked(root)).resolves.toBeUndefined();
    await ensureStorage(root);
    mkdirSync(join(root, '.ukazka', 'notes'));
    await expect(assertStorageNotLinked(root)).resolves.toBeUndefined();
  });

  it('is refused with a message that names the folder and the link', async () => {
    linkStorage();

    const error = await assertStorageNotLinked(root).catch((e: unknown) => e);

    expect(error).toMatchObject({ code: 'forbidden' });
    expect((error as Error).message).toContain(join(root, '.ukazka'));
    expect((error as Error).message).toMatch(/symbolic link/);
  });

  it('is refused for the notes and attachments folders too', async () => {
    await ensureStorage(root);
    symlinkSync(elsewhere, join(root, '.ukazka', 'notes'));
    await expect(assertStorageNotLinked(root)).rejects.toMatchObject({ code: 'forbidden' });
    rmSync(join(root, '.ukazka', 'notes'));
    symlinkSync(elsewhere, join(root, '.ukazka', 'attachments'));
    await expect(assertStorageNotLinked(root)).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('stops ensureStorage before it writes anything through the link', async () => {
    linkStorage();

    await expect(ensureStorage(root)).rejects.toMatchObject({ code: 'forbidden' });

    expect(readdirSync(elsewhere)).toEqual([]);
  });

  it('stops the note repository from listing, reading and creating', async () => {
    linkStorage();
    const repo = createNoteRepository({ root, onWarning: () => undefined });

    await expect(repo.list()).rejects.toMatchObject({ code: 'forbidden' });
    await expect(repo.get(1)).rejects.toMatchObject({ code: 'forbidden' });
    await expect(
      repo.create((id) => createNote(id, validCreateInput(), { at: '2026-11-11T10:00:00.000Z' })),
    ).rejects.toMatchObject({ code: 'forbidden' });
    expect(readdirSync(elsewhere)).toEqual([]);
  });

  it('stops the attachment repository from saving through the link', async () => {
    linkStorage();
    const attachments = createAttachmentRepository(root);

    await expect(
      attachments.save(1, 1, [{ ext: 'png', mime: 'image/png', bytes: Buffer.from('x') }]),
    ).rejects.toMatchObject({ code: 'forbidden' });
    expect(readdirSync(elsewhere)).toEqual([]);
  });
});

describe('files of the storage that are links', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'ukazka-file-link-'));
    writeFileSync(join(dir, 'real.txt'), 'inside');
    writeFileSync(join(dir, 'target.txt'), 'outside');
    symlinkSync(join(dir, 'target.txt'), join(dir, 'link.txt'));
    symlinkSync(join(dir, 'missing.txt'), join(dir, 'dangling.txt'));
    mkdirSync(join(dir, 'folder'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('reads a regular file', async () => {
    expect((await statStorageFile(join(dir, 'real.txt'))).size).toBe(6);
    expect((await readStorageFile(join(dir, 'real.txt'))).toString()).toBe('inside');
  });

  it.each(['link.txt', 'dangling.txt', 'folder'])(
    'refuses %s as not a regular file',
    async (name) => {
      await expect(statStorageFile(join(dir, name))).rejects.toBeInstanceOf(StorageLinkError);
    },
  );

  it('refuses to read through a link even when the check came first', async () => {
    await expect(readStorageFile(join(dir, 'link.txt'))).rejects.toBeInstanceOf(StorageLinkError);
  });

  it('lets a missing file through as ENOENT', async () => {
    await expect(statStorageFile(join(dir, 'nope.txt'))).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(readStorageFile(join(dir, 'nope.txt'))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
