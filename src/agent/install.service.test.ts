import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AGENTS_SECTION_END, AGENTS_SECTION_START, installAgentCommands } from './install.service';
import { SKILL_DESCRIPTION, WORKFLOW_BODY } from './workflow.template';

describe('installAgentCommands', () => {
  let root: string;
  let home: string;

  const read = (...parts: string[]) => readFileSync(join(...parts), 'utf8');
  const install = (flags: { claude?: boolean; codex?: boolean; global?: boolean } = {}) =>
    installAgentCommands({
      root,
      homeDir: home,
      claude: flags.claude ?? true,
      codex: flags.codex ?? true,
      global: flags.global ?? false,
    });

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-install-root-'));
    home = mkdtempSync(join(tmpdir(), 'ukazka-install-home-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
  });

  describe('in the project', () => {
    it('writes a Claude skill with frontmatter and the workflow body', async () => {
      const result = await install({ codex: false });

      const file = join(root, '.claude', 'skills', 'ukazka', 'SKILL.md');
      expect(result.written).toContain(file);
      const text = read(file);
      expect(text.startsWith('---\nname: ukazka\n')).toBe(true);
      expect(text).toContain(`description: ${JSON.stringify(SKILL_DESCRIPTION)}`);
      expect(text).toContain(WORKFLOW_BODY);
      expect(text).not.toContain('UKAZKA_AGENT=codex');
    });

    it('creates AGENTS.md for Codex with a marked section and the agent-name line', async () => {
      await install({ claude: false });

      const text = read(root, 'AGENTS.md');
      expect(text).toContain(AGENTS_SECTION_START);
      expect(text).toContain(AGENTS_SECTION_END);
      expect(text).toContain(WORKFLOW_BODY);
      expect(text.indexOf('UKAZKA_AGENT=codex')).toBeGreaterThan(
        text.indexOf(AGENTS_SECTION_START),
      );
      expect(text.indexOf('UKAZKA_AGENT=codex')).toBeLessThan(text.indexOf(WORKFLOW_BODY));
      expect(existsSync(join(root, '.claude'))).toBe(false);
    });

    it('serves both agents by default and creates the self-ignoring storage', async () => {
      await install();

      expect(existsSync(join(root, '.claude', 'skills', 'ukazka', 'SKILL.md'))).toBe(true);
      expect(existsSync(join(root, 'AGENTS.md'))).toBe(true);
      expect(read(root, '.ukazka', '.gitignore').trim()).toBe('*');
    });

    it('keeps the rest of an existing AGENTS.md and does not duplicate the section on rerun', async () => {
      const before = '# Project rules\n\nBe nice.\n';
      writeFileSync(join(root, 'AGENTS.md'), before);

      await install({ claude: false });
      const first = read(root, 'AGENTS.md');
      await install({ claude: false });
      const second = read(root, 'AGENTS.md');

      expect(first.startsWith(before)).toBe(true);
      expect(second).toBe(first);
      expect(second.split(AGENTS_SECTION_START)).toHaveLength(2);
      expect(second.split(AGENTS_SECTION_END)).toHaveLength(2);
    });

    it('replaces an outdated section in place and keeps text on both sides', async () => {
      writeFileSync(
        join(root, 'AGENTS.md'),
        `top\n\n${AGENTS_SECTION_START}\nold text\n${AGENTS_SECTION_END}\n\nbottom\n`,
      );

      await install({ claude: false });

      const text = read(root, 'AGENTS.md');
      expect(text).not.toContain('old text');
      expect(text.startsWith('top\n\n')).toBe(true);
      expect(text.endsWith('\n\nbottom\n')).toBe(true);
      expect(text).toContain(WORKFLOW_BODY);
    });

    it('refuses to touch AGENTS.md when the markers are damaged', async () => {
      const damaged = `x\n${AGENTS_SECTION_START}\nno end marker\n`;
      writeFileSync(join(root, 'AGENTS.md'), damaged);

      await expect(install({ claude: false })).rejects.toThrow(/marker/i);

      expect(read(root, 'AGENTS.md')).toBe(damaged);
    });

    it('overwrites an existing Claude skill file', async () => {
      const file = join(root, '.claude', 'skills', 'ukazka', 'SKILL.md');
      mkdirSync(join(root, '.claude', 'skills', 'ukazka'), { recursive: true });
      writeFileSync(file, 'stale');

      await install({ codex: false });

      expect(read(file)).toContain(WORKFLOW_BODY);
    });

    it('never writes into the home directory', async () => {
      await install();

      expect(existsSync(join(home, '.claude'))).toBe(false);
      expect(existsSync(join(home, '.codex'))).toBe(false);
    });
  });

  describe('with --global', () => {
    it('writes skills into the home directory for both agents and leaves the project alone', async () => {
      const result = await install({ global: true });

      const claude = join(home, '.claude', 'skills', 'ukazka', 'SKILL.md');
      const codex = join(home, '.codex', 'skills', 'ukazka', 'SKILL.md');
      expect(result.written.sort()).toEqual([claude, codex].sort());
      expect(read(claude)).not.toContain('UKAZKA_AGENT=codex');
      const codexText = read(codex);
      expect(codexText.startsWith('---\nname: ukazka\n')).toBe(true);
      expect(codexText).toContain('UKAZKA_AGENT=codex');
      expect(existsSync(join(root, '.claude'))).toBe(false);
      expect(existsSync(join(root, 'AGENTS.md'))).toBe(false);
      expect(existsSync(join(root, '.ukazka'))).toBe(false);
    });

    it('writes nothing and says so when an installed skill is already the current one', async () => {
      const first = await install({ global: true });
      const claude = join(home, '.claude', 'skills', 'ukazka', 'SKILL.md');
      const past = new Date(Date.now() - 3_600_000);
      utimesSync(claude, past, past);

      const second = await install({ global: true });

      expect(first.replaced).toEqual([]);
      expect(second.written).toEqual([]);
      expect(second.replaced).toEqual([]);
      expect(second.unchanged.sort()).toEqual(first.written.sort());
      // The file system keeps nanoseconds, so the float may be a hair off the integer.
      expect(statSync(claude).mtimeMs).toBeCloseTo(past.getTime(), 0);
    });

    it('reports a skill that differs as replaced, and replaces it', async () => {
      await install({ global: true });
      const claude = join(home, '.claude', 'skills', 'ukazka', 'SKILL.md');
      writeFileSync(claude, 'edited by hand');

      const result = await install({ global: true });

      expect(result.replaced).toEqual([claude]);
      expect(result.written).toContain(claude);
      expect(result.unchanged).toEqual([join(home, '.codex', 'skills', 'ukazka', 'SKILL.md')]);
      expect(read(claude)).toContain(WORKFLOW_BODY);
    });

    it('does not call a freshly created skill replaced', async () => {
      const result = await install({ global: true, codex: false });

      expect(result.replaced).toEqual([]);
      expect(result.unchanged).toEqual([]);
    });

    it('honours the narrowing flags', async () => {
      await install({ global: true, claude: false });

      expect(existsSync(join(home, '.claude'))).toBe(false);
      expect(existsSync(join(home, '.codex', 'skills', 'ukazka', 'SKILL.md'))).toBe(true);
    });
  });

  describe('when a target is a symbolic link', () => {
    let outside: string;

    beforeEach(() => {
      outside = join(home, 'precious.txt');
      writeFileSync(outside, 'do not touch');
    });

    it('refuses to write the skill through a link and leaves the target alone', async () => {
      const dir = join(root, '.claude', 'skills', 'ukazka');
      mkdirSync(dir, { recursive: true });
      symlinkSync(outside, join(dir, 'SKILL.md'));

      await expect(install({ codex: false })).rejects.toThrow(/symbolic link/);

      expect(read(outside)).toBe('do not touch');
    });

    it('refuses AGENTS.md that is a link, even a dangling one', async () => {
      symlinkSync(join(home, 'not-there.txt'), join(root, 'AGENTS.md'));

      await expect(install({ claude: false })).rejects.toThrow(/AGENTS\.md is a symbolic link/);

      expect(existsSync(join(home, 'not-there.txt'))).toBe(false);
    });

    it('refuses a skill folder that is a link', async () => {
      const elsewhere = join(home, 'elsewhere');
      mkdirSync(elsewhere);
      mkdirSync(join(root, '.claude', 'skills'), { recursive: true });
      symlinkSync(elsewhere, join(root, '.claude', 'skills', 'ukazka'));

      await expect(install({ codex: false })).rejects.toThrow(/symbolic link/);

      expect(existsSync(join(elsewhere, 'SKILL.md'))).toBe(false);
    });

    it('refuses a global skill that is a link', async () => {
      const dir = join(home, '.codex', 'skills', 'ukazka');
      mkdirSync(dir, { recursive: true });
      symlinkSync(outside, join(dir, 'SKILL.md'));

      await expect(install({ global: true })).rejects.toThrow(/symbolic link/);

      expect(read(outside)).toBe('do not touch');
    });
  });
});
