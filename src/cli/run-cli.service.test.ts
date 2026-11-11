import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAttachmentRepository } from '../core/attachment.repository';
import { decodeAttachments } from '../core/attachment-decode.util';
import { createNoteRepository } from '../core/note.repository';
import { upload, validCreateInput } from '../core/note-input.fixture';
import { applyAction, createNote, type Note } from '../shared';
import type { CliContext } from './cli-context.types';
import { runCli } from './run-cli.service';

const AT = '2026-11-11T09:03:00.000Z';

describe('runCli', () => {
  let root: string;
  let home: string;

  const repo = () => createNoteRepository({ root, onWarning: () => undefined });
  const addNote = (text = 'Отступ великоват', page = '/pricing') =>
    repo().create((id) => {
      const input = validCreateInput({ text });
      input.page = { ...input.page, path: page };
      return createNote(id, input, { at: AT });
    });

  async function run(
    args: string[],
    extra: Partial<CliContext> = {},
  ): Promise<{ code: number; out: string; err: string }> {
    let out = '';
    let err = '';
    const code = await runCli(args, {
      stdout: { write: (text) => (out += text) },
      stderr: { write: (text) => (err += text) },
      cwd: root,
      env: {},
      homeDir: home,
      ...extra,
    });
    return { code, out, err };
  }

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'ukazka-cli-root-')));
    home = realpathSync(mkdtempSync(join(tmpdir(), 'ukazka-cli-home-')));
    mkdirSync(join(root, '.git'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
  });

  describe('general', () => {
    it('prints usage and exits 2 without a command', async () => {
      const { code, err } = await run([]);

      expect(code).toBe(2);
      expect(err).toContain('ukazka list');
    });

    it('prints usage to stdout and exits 0 for help', async () => {
      for (const args of [['help'], ['--help'], ['list', '--help']]) {
        const { code, out } = await run(args);
        expect(code).toBe(0);
        expect(out).toContain('ukazka');
      }
    });

    it('exits 2 for an unknown command or flag', async () => {
      expect((await run(['dance'])).code).toBe(2);
      const bad = await run(['list', '--wat']);
      expect(bad.code).toBe(2);
      expect(bad.err).toContain('--wat');
    });

    it('finds the storage from a nested directory', async () => {
      await addNote();
      const nested = join(root, 'src', 'deep');
      mkdirSync(nested, { recursive: true });

      const { code, out } = await run(['list'], { cwd: nested });

      expect(code).toBe(0);
      expect(out).toContain('#1 [open]');
    });

    it('honours --root', async () => {
      await addNote();
      const elsewhere = realpathSync(mkdtempSync(join(tmpdir(), 'ukazka-cli-else-')));

      const { out } = await run(['list', '--root', root], { cwd: elsewhere });

      expect(out).toContain('#1 [open]');
      rmSync(elsewhere, { recursive: true, force: true });
    });
  });

  describe('list', () => {
    it('shows the open notes in ascending order with a summary of the rest', async () => {
      await addNote('первое');
      await addNote('второе');
      await addNote('третье');
      await repo().update(2, (n) => applyAction(n, { type: 'start' }, { at: AT }));

      const { code, out } = await run(['list']);

      expect(code).toBe(0);
      expect(out.indexOf('#1 [open]')).toBeLessThan(out.indexOf('#3 [open]'));
      expect(out).not.toContain('#2 [');
      expect(out).toMatch(/Сводка: open 2, in_progress 1/);
    });

    it('says the queue is empty and still gives the summary', async () => {
      await addNote();
      await repo().update(1, (n) => applyAction(n, { type: 'resolve', text: 'ok' }, { at: AT }));

      const { code, out } = await run(['list']);

      expect(code).toBe(0);
      expect(out).toContain('Очередь пуста');
      expect(out).toContain(join(root, '.ukazka'));
      expect(out).toContain('review 1');
    });

    it('cannot be tricked by a page path into drawing a second note', async () => {
      await repo().create((id) => {
        const input = validCreateInput();
        input.page = { ...input.page, path: '/x\n#99 [open] /fake\u001b[2J' };
        return createNote(id, input, { at: AT });
      });

      const { out } = await run(['list']);

      expect(out.split('\n').filter((row) => row.startsWith('#'))).toHaveLength(1);
      expect(out).not.toContain('\u001b');
    });

    it('does not pass control characters from a damaged file into the warning', async () => {
      mkdirSync(join(root, '.ukazka', 'notes'), { recursive: true });
      writeFileSync(join(root, '.ukazka', 'notes', '0001.json'), '{"a": \u001b[2J nope');

      const { err } = await run(['list']);

      expect(err).toContain('skipping 0001.json');
      expect(err).not.toContain('\u001b');
    });

    it('skips a damaged note with a warning instead of failing the whole list', async () => {
      await addNote('хорошее');
      const broken = JSON.parse(readFileSync(join(root, '.ukazka', 'notes', '0001.json'), 'utf8'));
      writeFileSync(
        join(root, '.ukazka', 'notes', '0002.json'),
        JSON.stringify({ ...broken, id: 2, thread: [null] }),
      );
      const noRect = { ...broken, id: 3, anchor: { ...broken.anchor, rect: undefined } };
      writeFileSync(join(root, '.ukazka', 'notes', '0003.json'), JSON.stringify(noRect));

      const text = await run(['list']);
      const json = await run(['list', '--json']);

      expect(text.code).toBe(0);
      expect(text.out).toContain('#1 [open]');
      expect(text.out).not.toContain('#2 [');
      expect(text.err).toContain('skipping 0002.json');
      expect(text.err).toContain('skipping 0003.json');
      expect(JSON.parse(json.out).notes).toHaveLength(1);
    });

    it('refuses a storage folder that is a symbolic link, with exit 1 and a clear reason', async () => {
      const elsewhere = realpathSync(mkdtempSync(join(tmpdir(), 'ukazka-cli-target-')));
      symlinkSync(elsewhere, join(root, '.ukazka'));
      try {
        const { code, err } = await run(['list']);

        expect(code).toBe(1);
        expect(err).toContain('symbolic link');
        expect(err).toContain(join(root, '.ukazka'));
      } finally {
        rmSync(elsewhere, { recursive: true, force: true });
      }
    });

    it('says so when there are no notes at all', async () => {
      const { code, out } = await run(['list']);

      expect(code).toBe(0);
      expect(out).toContain('Замечаний пока нет');
      expect(out).toContain(join(root, '.ukazka'));
    });

    it('filters by --status, --all and --page', async () => {
      await addNote('a', '/pricing');
      await addNote('b', '/about');
      await repo().update(2, (n) => applyAction(n, { type: 'dismiss' }, { at: AT }));

      expect((await run(['list', '--status', 'dismissed'])).out).toContain('#2 [dismissed]');
      expect((await run(['list', '--status', 'dismissed'])).out).not.toContain('#1 [');
      const all = (await run(['list', '--all'])).out;
      expect(all).toContain('#1 [open]');
      expect(all).toContain('#2 [dismissed]');
      const page = (await run(['list', '--all', '--page', 'abo'])).out;
      expect(page).toContain('#2 [');
      expect(page).not.toContain('#1 [');
    });

    it('exits 2 for an unknown status', async () => {
      const { code, err } = await run(['list', '--status', 'nope']);

      expect(code).toBe(2);
      expect(err).toContain('nope');
    });

    it('prints exact data with --json', async () => {
      await addNote();

      const { code, out } = await run(['list', '--json']);

      const data = JSON.parse(out);
      expect(code).toBe(0);
      expect(data.notes).toHaveLength(1);
      expect(data.notes[0]).toMatchObject({ id: 1, status: 'open' });
      expect(data.summary).toEqual({ open: 1 });
    });
  });

  describe('show', () => {
    it('prints the labelled record the agent scenario refers to', async () => {
      await addNote();

      const { code, out } = await run(['show', '1']);

      expect(code).toBe(0);
      for (const label of [
        'замечание:',
        'код:',
        'селектор:',
        'элемент:',
        'стили:',
        'экран:',
        'переписка:',
      ]) {
        expect(out).toContain(label);
      }
      expect(out.startsWith('#1 [open] /pricing')).toBe(true);
    });

    it('prints absolute attachment paths that exist', async () => {
      const images = decodeAttachments([upload('png')]);
      await repo().create(async (id) => {
        const saved = await createAttachmentRepository(root).save(id, 1, images);
        return createNote(id, validCreateInput(), { at: AT, attachments: saved });
      });

      const { out } = await run(['show', '1']);

      const path = join(root, '.ukazka', 'attachments', '1-1.png');
      expect(out).toMatch(
        new RegExp(`^ {2}вложения: +${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'),
      );
      expect(existsSync(path)).toBe(true);
    });

    it('prints the note as json', async () => {
      const note = await addNote();

      const { out } = await run(['show', '1', '--json']);

      expect(JSON.parse(out)).toEqual(JSON.parse(JSON.stringify(note)));
    });

    it('exits 1 for a missing note and 2 for a bad id', async () => {
      const missing = await run(['show', '9']);
      expect(missing.code).toBe(1);
      expect(missing.err).toContain('#9');
      expect((await run(['show'])).code).toBe(2);
      expect((await run(['show', 'abc'])).code).toBe(2);
      expect((await run(['show', '1', '2'])).code).toBe(2);
    });
  });

  describe('start, resolve, ask', () => {
    it('starts, resolves and asks, recording the agent name and files', async () => {
      await addNote();
      await addNote();

      const started = await run(['start', '1', '--agent', 'codex']);
      const resolved = await run(
        ['resolve', '1', '-m', 'Убрал отступ', '--files', 'a.tsx, b.css'],
        {
          env: { UKAZKA_AGENT: 'codex' },
        },
      );
      const asked = await run(['ask', '2', '-m', 'Какой цвет?'], { env: { CLAUDECODE: '1' } });

      expect([started.code, resolved.code, asked.code]).toEqual([0, 0, 0]);
      expect(started.out).toContain('#1');
      expect(started.out).toContain('in_progress');
      const first = await repo().get(1);
      expect(first.status).toBe('review');
      expect(first.thread.at(-1)).toMatchObject({
        author: 'agent',
        agent: 'codex',
        kind: 'resolution',
        text: 'Убрал отступ',
        files: ['a.tsx', 'b.css'],
      });
      const second = await repo().get(2);
      expect(second.status).toBe('question');
      expect(second.thread.at(-1)).toMatchObject({ agent: 'claude', kind: 'question' });
    });

    it('picks the agent name: flag, then UKAZKA_AGENT, then CLAUDECODE, then "agent"', async () => {
      for (let i = 0; i < 4; i++) await addNote();

      await run(['resolve', '1', '-m', 'x', '--agent', 'flagged'], {
        env: { UKAZKA_AGENT: 'fromenv', CLAUDECODE: '1' },
      });
      await run(['resolve', '2', '-m', 'x'], { env: { UKAZKA_AGENT: 'fromenv', CLAUDECODE: '1' } });
      await run(['resolve', '3', '-m', 'x'], { env: { CLAUDECODE: '1' } });
      await run(['resolve', '4', '-m', 'x']);

      const names = await Promise.all(
        [1, 2, 3, 4].map(async (id) => (await repo().get(id)).thread.at(-1)?.agent),
      );
      expect(names).toEqual(['flagged', 'fromenv', 'claude', 'agent']);
    });

    it('accepts a message that starts with a dash', async () => {
      await addNote();

      const { code } = await run(['resolve', '1', '-m', '- убрал отступ']);

      expect(code).toBe(0);
      expect((await repo().get(1)).thread.at(-1)?.text).toBe('- убрал отступ');
    });

    it('exits 1 with the reason for a transition the status forbids', async () => {
      await addNote();
      await run(['resolve', '1', '-m', 'done']);

      const { code, err } = await run(['start', '1']);

      expect(code).toBe(1);
      expect(err).toContain('not allowed');
      expect((await repo().get(1)).status).toBe('review');
    });

    it('exits 1 for a missing note and for an invalid message', async () => {
      await addNote();

      expect((await run(['start', '7'])).code).toBe(1);
      const tooLong = await run(['resolve', '1', '-m', 'x'.repeat(5000)]);
      expect(tooLong.code).toBe(1);
      expect((await repo().get(1)).status).toBe('open');
    });

    it('exits 2 when the message is missing', async () => {
      await addNote();

      for (const command of ['resolve', 'ask']) {
        const { code, err } = await run([command, '1']);
        expect(code).toBe(2);
        expect(err).toContain('-m');
      }
      expect((await run(['resolve', '1', '-m', '   '])).code).toBe(2);
    });

    it('does not create notes: CLI only changes existing ones', async () => {
      const { code } = await run(['start', '1']);

      expect(code).toBe(1);
      expect(existsSync(join(root, '.ukazka', 'notes'))).toBe(false);
    });
  });

  describe('status', () => {
    it('reports the root and counts per status', async () => {
      await addNote();
      await addNote();
      await repo().update(2, (n: Note) => applyAction(n, { type: 'dismiss' }, { at: AT }));

      const { code, out } = await run(['status']);

      expect(code).toBe(0);
      expect(out).toContain(root);
      expect(out).toContain(join(root, '.ukazka'));
      expect(out).toContain('всего 2');
      expect(out).toContain('open 1');
      expect(out).toContain('dismissed 1');
    });

    it('works on an empty project', async () => {
      const { code, out } = await run(['status']);

      expect(code).toBe(0);
      expect(out).toContain('всего 0');
    });
  });

  describe('init', () => {
    it('installs for both agents into the project, once, however many runs', async () => {
      const first = await run(['init']);
      const text = readFileSync(join(root, 'AGENTS.md'), 'utf8');
      const second = await run(['init']);

      expect([first.code, second.code]).toEqual([0, 0]);
      expect(first.out).toContain(join(root, '.claude', 'skills', 'ukazka', 'SKILL.md'));
      expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).toBe(text);
      expect(text.split('<!-- ukazka:start -->')).toHaveLength(2);
      expect(readFileSync(join(root, '.ukazka', '.gitignore'), 'utf8').trim()).toBe('*');
    });

    it('exits with 1 and an explanation when a target is a symbolic link', async () => {
      const outside = join(home, 'precious.txt');
      writeFileSync(outside, 'do not touch');
      symlinkSync(outside, join(root, 'AGENTS.md'));

      const { code, err } = await run(['init', '--codex']);

      expect(code).toBe(1);
      expect(err).toMatch(/symbolic link/);
      expect(readFileSync(outside, 'utf8')).toBe('do not touch');
    });

    it('narrows with --claude and --codex', async () => {
      await run(['init', '--claude']);
      expect(existsSync(join(root, '.claude', 'skills', 'ukazka', 'SKILL.md'))).toBe(true);
      expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);

      await run(['init', '--codex']);
      expect(existsSync(join(root, 'AGENTS.md'))).toBe(true);
    });

    it('installs into the given home with --global and not into the project', async () => {
      const { code } = await run(['init', '--global']);

      expect(code).toBe(0);
      expect(existsSync(join(home, '.claude', 'skills', 'ukazka', 'SKILL.md'))).toBe(true);
      expect(existsSync(join(home, '.codex', 'skills', 'ukazka', 'SKILL.md'))).toBe(true);
      expect(existsSync(join(root, '.claude'))).toBe(false);
      expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);
    });

    it('tells what init --global did with each skill: written, unchanged, replaced', async () => {
      const claude = join(home, '.claude', 'skills', 'ukazka', 'SKILL.md');
      const codex = join(home, '.codex', 'skills', 'ukazka', 'SKILL.md');

      const first = await run(['init', '--global']);
      const second = await run(['init', '--global']);
      writeFileSync(claude, 'edited by hand');
      const third = await run(['init', '--global']);

      expect(first.out).toContain(`записано: ${claude}`);
      expect(second.out).toContain(`без изменений: ${claude}`);
      expect(second.out).toContain(`без изменений: ${codex}`);
      expect(second.out).not.toContain('записано');
      expect(third.out).toContain(`заменён (содержимое отличалось): ${claude}`);
      expect(third.out).toContain(`без изменений: ${codex}`);
      expect(readFileSync(claude, 'utf8')).not.toBe('edited by hand');
    });

    it('exits 1 and leaves the file alone when AGENTS.md markers are damaged', async () => {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(join(root, 'AGENTS.md'), '<!-- ukazka:start -->\nhalf\n');

      const { code, err } = await run(['init', '--codex']);

      expect(code).toBe(1);
      expect(err).toContain('marker');
      expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).toBe('<!-- ukazka:start -->\nhalf\n');
    });
  });

  describe('serve', () => {
    it('serves until aborted, then stops and exits 0', async () => {
      const controller = new AbortController();
      let out = '';
      const running = runCli(['serve', '--port', '0'], {
        stdout: { write: (text) => (out += text) },
        stderr: { write: () => undefined },
        cwd: root,
        env: {},
        homeDir: home,
        signal: controller.signal,
      });
      const start = Date.now();
      while (!/http:\/\/127\.0\.0\.1:\d+/.test(out)) {
        if (Date.now() - start > 3000) throw new Error('server did not start');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(out)?.[0] ?? '';

      const health = await fetch(`${url}/__ukazka/api/health`);
      controller.abort();
      const code = await running;

      expect(health.status).toBe(200);
      expect(code).toBe(0);
      await expect(fetch(`${url}/__ukazka/api/health`)).rejects.toThrow();
    });

    async function startServe(args: string[]) {
      const controller = new AbortController();
      let out = '';
      const running = runCli(['serve', '--port', '0', ...args], {
        stdout: { write: (text) => (out += text) },
        stderr: { write: () => undefined },
        cwd: root,
        env: {},
        homeDir: home,
        signal: controller.signal,
      });
      const start = Date.now();
      while (!/http:\/\/127\.0\.0\.1:\d+/.test(out)) {
        if (Date.now() - start > 3000) throw new Error('server did not start');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(out)?.[0] ?? '';
      return {
        url,
        out: () => out,
        stop: async () => {
          controller.abort();
          await running;
        },
      };
    }

    it('trusts only its own origin without --allow-origin and says so', async () => {
      const served = await startServe([]);
      const foreign = await fetch(`${served.url}/__ukazka/api/notes`, {
        headers: { origin: 'http://localhost:5173' },
      });
      const own = await fetch(`${served.url}/__ukazka/api/notes`, {
        headers: { origin: served.url },
      });
      const text = served.out();
      await served.stop();

      expect(foreign.status).toBe(403);
      expect(own.status).toBe(200);
      expect(text).toContain('--allow-origin');
      expect(text).toMatch(/источник/);
    });

    it('accepts a repeated --allow-origin and lists the origins at start', async () => {
      const served = await startServe([
        '--allow-origin',
        'http://localhost:5173',
        '--allow-origin=http://localhost:3000/',
      ]);
      const first = await fetch(`${served.url}/__ukazka/api/notes`, {
        headers: { origin: 'http://localhost:5173' },
      });
      const second = await fetch(`${served.url}/__ukazka/api/notes`, {
        headers: { origin: 'http://localhost:3000' },
      });
      const other = await fetch(`${served.url}/__ukazka/api/notes`, {
        headers: { origin: 'http://localhost:4000' },
      });
      const text = served.out();
      await served.stop();

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(other.status).toBe(403);
      expect(text).toContain('http://localhost:5173');
      expect(text).toContain('http://localhost:3000');
    });

    it.each(['localhost:5173', 'null', 'ftp://localhost', 'http://localhost:5173/app', '*'])(
      'exits 2 for the invalid --allow-origin "%s"',
      async (origin) => {
        const { code, err } = await run(['serve', '--port', '0', '--allow-origin', origin]);

        expect(code).toBe(2);
        expect(err).toContain('--allow-origin');
      },
    );

    it('describes --allow-origin in the usage text', async () => {
      expect((await run(['--help'])).out).toContain('--allow-origin');
    });

    it('exits 2 for a bad port', async () => {
      for (const port of ['abc', '70000', '-1']) {
        expect((await run(['serve', '--port', port])).code).toBe(2);
      }
    });

    it('exits 1 when the port is busy', async () => {
      const controller = new AbortController();
      let out = '';
      const first = runCli(['serve', '--port', '0'], {
        stdout: { write: (text) => (out += text) },
        stderr: { write: () => undefined },
        cwd: root,
        env: {},
        homeDir: home,
        signal: controller.signal,
      });
      while (!/:\d+/.test(out)) await new Promise((resolve) => setTimeout(resolve, 10));
      const port = /127\.0\.0\.1:(\d+)/.exec(out)?.[1] ?? '';

      const second = await run(['serve', '--port', port]);
      controller.abort();
      await first;

      expect(second.code).toBe(1);
      expect(second.err).toContain('EADDRINUSE');
    });
  });
});
