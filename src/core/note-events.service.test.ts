import { EventEmitter } from 'node:events';
import {
  type FSWatcher,
  mkdirSync,
  mkdtempSync,
  rmSync,
  unlinkSync,
  type watch,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyAction, createNote, type NoteEvent } from '../shared';
import { createNoteRepository } from './note.repository';
import { createNoteEventsService, type NoteEventsService } from './note-events.service';
import { validCreateInput } from './note-input.fixture';

const AT = '2026-11-11T10:00:00.000Z';

async function waitFor(check: () => boolean, ms = 3000): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > ms) throw new Error('timed out waiting for an event');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('note events service', () => {
  let root: string;
  let service: NoteEventsService;
  let received: NoteEvent[];

  const writer = () => createNoteRepository({ root, onWarning: () => undefined });

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-events-'));
    received = [];
    service = createNoteEventsService({ root, pollMs: 100, onWarning: () => undefined });
    await service.ensureStarted();
    service.subscribe((event) => received.push(event));
  });

  afterEach(async () => {
    await service.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('delivers a note created by another repository instance', async () => {
    const note = await writer().create((id) => createNote(id, validCreateInput(), { at: AT }));

    await waitFor(() => received.length > 0);

    expect(received[0]).toEqual({ type: 'upsert', note });
  });

  it('delivers a status change made by another instance (the CLI case)', async () => {
    const repo = writer();
    const note = await repo.create((id) => createNote(id, validCreateInput(), { at: AT }));
    await waitFor(() => received.length === 1);

    await repo.update(note.id, (current) =>
      applyAction(current, { type: 'start' }, { at: AT, agent: 'claude' }),
    );
    await waitFor(() => received.length === 2);

    const last = received[1];
    expect(last?.type === 'upsert' && last.note.status).toBe('in_progress');
  });

  it('does not broadcast the same state twice', async () => {
    const repo = writer();
    await repo.create((id) => createNote(id, validCreateInput(), { at: AT }));
    await waitFor(() => received.length === 1);

    // Several poll rounds and watcher passes without any change.
    await new Promise((resolve) => setTimeout(resolve, 450));

    expect(received).toHaveLength(1);
  });

  it('announces a removed file', async () => {
    const note = await writer().create((id) => createNote(id, validCreateInput(), { at: AT }));
    await waitFor(() => received.length === 1);

    unlinkSync(join(root, '.ukazka', 'notes', '0001.json'));
    await waitFor(() => received.length === 2);

    expect(received[1]).toEqual({ type: 'remove', id: note.id });
  });

  it('ignores lock files: no events, no warnings', async () => {
    const warnings: string[] = [];
    const quiet = createNoteEventsService({
      root,
      pollMs: 50,
      debounceMs: 5,
      onWarning: (m) => warnings.push(m),
    });
    const seen: NoteEvent[] = [];
    await quiet.ensureStarted();
    quiet.subscribe((event) => seen.push(event));

    writeFileSync(join(root, '.ukazka', 'notes', '0001.json.lock'), '{ not json');
    await new Promise((resolve) => setTimeout(resolve, 300));
    await quiet.close();

    expect(seen).toEqual([]);
    expect(warnings).toEqual([]);
  });

  describe('subscribeWithSnapshot', () => {
    it('hands the current state of every note to the new listener before any change', async () => {
      const repo = writer();
      const first = await repo.create((id) => createNote(id, validCreateInput(), { at: AT }));
      const second = await repo.create((id) => createNote(id, validCreateInput(), { at: AT }));
      await waitFor(() => received.length === 2);
      const fresh: NoteEvent[] = [];

      const unsubscribe = await service.subscribeWithSnapshot((event) => fresh.push(event));

      expect(fresh).toEqual([
        { type: 'upsert', note: first },
        { type: 'upsert', note: second },
      ]);
      unsubscribe();
    });

    it('loses and duplicates nothing for a change made right after subscribing', async () => {
      const repo = writer();
      const note = await repo.create((id) => createNote(id, validCreateInput(), { at: AT }));
      await waitFor(() => received.length === 1);
      const fresh: NoteEvent[] = [];

      await service.subscribeWithSnapshot((event) => fresh.push(event));
      await repo.update(note.id, (current) =>
        applyAction(current, { type: 'start' }, { at: AT, agent: 'claude' }),
      );
      await waitFor(() => fresh.length === 2);
      await new Promise((resolve) => setTimeout(resolve, 250));

      expect(fresh.map((e) => e.type === 'upsert' && e.note.status)).toEqual([
        'open',
        'in_progress',
      ]);
    });

    it('starts the service when it is not started yet', async () => {
      const cold = createNoteEventsService({ root, pollMs: 100, onWarning: () => undefined });
      const note = await writer().create((id) => createNote(id, validCreateInput(), { at: AT }));
      const fresh: NoteEvent[] = [];

      await cold.subscribeWithSnapshot((event) => fresh.push(event));
      await cold.close();

      expect(fresh).toEqual([{ type: 'upsert', note }]);
    });
  });

  it('stops delivering after unsubscribe and after close', async () => {
    const extra: NoteEvent[] = [];
    const unsubscribe = service.subscribe((event) => extra.push(event));
    unsubscribe();
    await writer().create((id) => createNote(id, validCreateInput(), { at: AT }));
    await waitFor(() => received.length === 1);
    await service.close();
    await writer().create((id) => createNote(id, validCreateInput(), { at: AT }));
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(extra).toEqual([]);
    expect(received).toHaveLength(1);
  });
});

describe('note events service: failures', () => {
  let root: string;
  let warnings: string[];
  const services: NoteEventsService[] = [];

  const make = (extra: Partial<Parameters<typeof createNoteEventsService>[0]> = {}) => {
    const service = createNoteEventsService({
      root,
      pollMs: 50,
      debounceMs: 5,
      onWarning: (message) => warnings.push(message),
      ...extra,
    });
    services.push(service);
    return service;
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-events-fail-'));
    warnings = [];
  });

  afterEach(async () => {
    for (const service of services.splice(0)) await service.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('tries again after a failed start instead of caching the failure', async () => {
    writeFileSync(join(root, '.ukazka'), 'a file where the storage directory should be');
    const service = make();

    await expect(service.ensureStarted()).rejects.toThrow();
    await expect(service.ensureStarted()).rejects.toThrow();
    rmSync(join(root, '.ukazka'));

    await expect(service.ensureStarted()).resolves.toBeUndefined();
  });

  it('serves a stream request after the failure has been fixed', async () => {
    writeFileSync(join(root, '.ukazka'), 'x');
    const service = make();
    await expect(service.subscribeWithSnapshot(() => undefined)).rejects.toThrow();
    rmSync(join(root, '.ukazka'));
    const note = await createNoteRepository({ root, onWarning: () => undefined }).create((id) =>
      createNote(id, validCreateInput(), { at: AT }),
    );
    const got: NoteEvent[] = [];

    await service.subscribeWithSnapshot((event) => got.push(event));

    expect(got).toEqual([{ type: 'upsert', note }]);
  });

  it('warns once per cause when the start keeps failing', async () => {
    writeFileSync(join(root, '.ukazka'), 'x');
    const service = make();

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await service.ensureStarted().catch(() => undefined);
    }

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/start/i);
  });

  it('reports a failing rescan once, keeps polling and recovers', async () => {
    const service = make();
    await service.ensureStarted();
    const got: NoteEvent[] = [];
    service.subscribe((event) => got.push(event));
    const notesDir = join(root, '.ukazka', 'notes');
    rmSync(notesDir, { recursive: true });
    writeFileSync(notesDir, 'a file where the notes directory should be');

    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/notes/);

    rmSync(notesDir);
    const note = await createNoteRepository({ root, onWarning: () => undefined }).create((id) =>
      createNote(id, validCreateInput(), { at: AT }),
    );
    await waitFor(() => got.length > 0);

    expect(got[0]).toEqual({ type: 'upsert', note });
  });

  describe('watcher', () => {
    function fakeWatch() {
      const installed: Array<{ watcher: FSWatcher; closed: boolean }> = [];
      const watchFn = (() => {
        const watcher = new EventEmitter() as FSWatcher;
        const entry = { watcher, closed: false };
        watcher.close = () => {
          entry.closed = true;
        };
        installed.push(entry);
        return watcher;
      }) as unknown as typeof watch;
      return { installed, watchFn };
    }

    it('installs a new watcher after the notes directory disappears and comes back', async () => {
      const { installed, watchFn } = fakeWatch();
      const service = make({ watchFn });
      await service.ensureStarted();
      expect(installed).toHaveLength(1);

      rmSync(join(root, '.ukazka', 'notes'), { recursive: true });
      await waitFor(() => installed[0]?.closed === true);
      expect(installed).toHaveLength(1);

      mkdirSync(join(root, '.ukazka', 'notes'));
      await waitFor(() => installed.length === 2);

      expect(installed[1]?.closed).toBe(false);
    });

    it('replaces a watcher that reported an error, and says so once', async () => {
      const { installed, watchFn } = fakeWatch();
      const service = make({ watchFn });
      await service.ensureStarted();

      installed[0]?.watcher.emit('error', new Error('EMFILE: too many open files'));
      installed[0]?.watcher.emit('error', new Error('EMFILE: too many open files'));
      await waitFor(() => installed.length === 2);

      expect(installed[0]?.closed).toBe(true);
      expect(warnings.filter((message) => message.includes('EMFILE'))).toHaveLength(1);
    });
  });
});
