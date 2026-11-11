import { mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createUkazkaHandler } from './http.middleware';
import { STALE_LEFTOVER_MS, sweepStorage } from './storage-sweep.util';

describe('sweepStorage', () => {
  let root: string;
  let notes: string;
  let attachments: string;

  const put = (dir: string, name: string, content: string, ageMs = 0) => {
    const path = join(dir, name);
    writeFileSync(path, content);
    const when = new Date(Date.now() - ageMs);
    utimesSync(path, when, when);
  };
  const names = (dir: string) => readdirSync(dir).sort();
  const OLD = STALE_LEFTOVER_MS + 5000;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-sweep-'));
    notes = join(root, '.ukazka', 'notes');
    attachments = join(root, '.ukazka', 'attachments');
    mkdirSync(notes, { recursive: true });
    mkdirSync(attachments, { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('removes old empty reservations and old temporary files, in both directories', async () => {
    put(notes, '0002.json', '', OLD);
    put(notes, '0003.json.123.abcd.tmp', '{"half', OLD);
    put(attachments, '3-1.png.456.ef01.tmp', 'x', OLD);
    put(notes, '0004.json.reaper', '', OLD);

    const removed = await sweepStorage(root);

    expect(removed).toBe(4);
    expect(names(notes)).toEqual([]);
    expect(names(attachments)).toEqual([]);
  });

  it('keeps fresh files, which may belong to a write in progress', async () => {
    put(notes, '0002.json', '', 1000);
    put(notes, '0003.json.123.abcd.tmp', 'partial', 1000);
    put(notes, '0004.json.reaper', '', 1000);

    expect(await sweepStorage(root)).toBe(0);
    expect(names(notes)).toHaveLength(3);
  });

  it('keeps notes with content, attachments and locks however old they are', async () => {
    put(notes, '0001.json', '{"id":1}', OLD);
    put(notes, '0001.json.lock', '{}', OLD);
    put(attachments, '1-1.png', 'png', OLD);
    put(root, 'other.tmp', 'not ours', OLD);

    expect(await sweepStorage(root)).toBe(0);
    expect(names(notes)).toEqual(['0001.json', '0001.json.lock']);
    expect(names(attachments)).toEqual(['1-1.png']);
    expect(readdirSync(root)).toContain('other.tmp');
  });

  it('does nothing when there is no storage yet', async () => {
    rmSync(join(root, '.ukazka'), { recursive: true });

    expect(await sweepStorage(root)).toBe(0);
  });

  it('runs when the request handler is created', async () => {
    put(notes, '0009.json', '', OLD);
    put(notes, '0008.json.1.aa.tmp', 'x', OLD);

    const handler = createUkazkaHandler({ root });
    const start = Date.now();
    while (names(notes).length > 0 && Date.now() - start < 3000) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    await handler.close();

    expect(names(notes)).toEqual([]);
  });
});
