import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Note } from '../shared';
import { createAttachmentRepository, nextAttachmentIndex } from './attachment.repository';
import { decodeAttachments } from './attachment-decode.util';
import { upload } from './note-input.fixture';

describe('attachment repository', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-att-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  describe('read', () => {
    it('returns the bytes of a stored file and null for a missing one', async () => {
      const repo = createAttachmentRepository(root);
      await repo.save(1, 1, images('png'));

      expect((await repo.read('1-1.png'))?.length).toBe(32);
      expect(await repo.read('1-2.png')).toBeNull();
    });

    it('refuses a link to a foreign file, once, by file name', async () => {
      const warnings: string[] = [];
      const repo = createAttachmentRepository(root, (message) => warnings.push(message));
      const outside = join(root, 'outside.png');
      writeFileSync(outside, 'foreign file');
      mkdirSync(join(root, '.ukazka', 'attachments'), { recursive: true });
      symlinkSync(outside, join(root, '.ukazka', 'attachments', '1-1.png'));

      expect(await repo.read('1-1.png')).toBeNull();
      expect(await repo.read('1-1.png')).toBeNull();

      expect(warnings).toEqual(['refusing 1-1.png: symlink']);
    });

    it('refuses a name outside the generated pattern', async () => {
      await expect(createAttachmentRepository(root).read('../x.png')).rejects.toThrow(/Invalid/);
    });
  });

  const images = (...kinds: Array<'png' | 'jpeg' | 'gif'>) =>
    decodeAttachments(kinds.map((kind) => upload(kind)));

  it('saves files as <note id>-<n>.<ext> and describes them', async () => {
    const repo = createAttachmentRepository(root);

    const saved = await repo.save(4, 1, images('png', 'jpeg'));

    expect(saved).toEqual([
      { file: '4-1.png', mime: 'image/png', bytes: 32 },
      { file: '4-2.jpg', mime: 'image/jpeg', bytes: 32 },
    ]);
    expect(readdirSync(join(root, '.ukazka', 'attachments')).sort()).toEqual([
      '4-1.png',
      '4-2.jpg',
    ]);
  });

  it('continues numbering from the given index', async () => {
    const saved = await createAttachmentRepository(root).save(4, 3, images('gif'));

    expect(saved[0]?.file).toBe('4-3.gif');
  });

  it('writes the exact bytes', async () => {
    const repo = createAttachmentRepository(root);
    const [image] = images('png');
    const [saved] = await repo.save(1, 1, image ? [image] : []);

    expect(readFileSync(repo.pathOf(saved?.file ?? ''))).toEqual(image?.bytes);
  });

  it('removes saved files and ignores missing ones', async () => {
    const repo = createAttachmentRepository(root);
    const saved = await repo.save(2, 1, images('png'));

    await repo.remove([...saved.map((a) => a.file), '2-9.png']);

    expect(existsSync(repo.pathOf('2-1.png'))).toBe(false);
  });

  it('refuses names that do not match the generated pattern', () => {
    const repo = createAttachmentRepository(root);

    expect(repo.isValidName('1-1.png')).toBe(true);
    for (const bad of ['../1-1.png', '1-1.png/../../x', '1-1.svg', 'a-b.png', '1-1.PNG', '']) {
      expect(repo.isValidName(bad)).toBe(false);
    }
    expect(() => repo.pathOf('../secret')).toThrow();
  });

  it('numbers continue across all messages of a note', () => {
    const note = {
      thread: [
        { attachments: [{ file: '7-1.png' }, { file: '7-2.png' }] },
        { attachments: [{ file: '7-3.jpg' }] },
        {},
      ],
    } as unknown as Note;

    expect(nextAttachmentIndex(note)).toBe(4);
    expect(nextAttachmentIndex({ thread: [{}] } as unknown as Note)).toBe(1);
  });
});
