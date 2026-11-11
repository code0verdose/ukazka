import { constants } from 'node:fs';
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ensureStorage } from '../core/storage.util';
import { SKILL_DESCRIPTION, SKILL_NAME, WORKFLOW_BODY } from './workflow.template';

export const AGENTS_SECTION_START = '<!-- ukazka:start -->';
export const AGENTS_SECTION_END = '<!-- ukazka:end -->';

const CODEX_AGENT_LINE =
  'Перед командами `ukazka` выставь имя агента: `UKAZKA_AGENT=codex` (например, `UKAZKA_AGENT=codex npx --no ukazka list`).';

export interface InstallOptions {
  /** Project root: gets the project-level files and the storage directory. */
  root: string;
  /** Home directory for --global installs. Passed in so tests never touch the real one. */
  homeDir: string;
  /** Install for Claude Code. */
  claude: boolean;
  /** Install for Codex. */
  codex: boolean;
  /** Install into the home directory instead of the project. */
  global: boolean;
}

export interface InstallResult {
  /** Absolute paths of the files written (new or replaced), in write order. */
  written: string[];
  /** The part of `written` that existed with different content and was overwritten. */
  replaced: string[];
  /** Files that already had exactly the content to install; they were not touched. */
  unchanged: string[];
}

type Outcome = 'created' | 'replaced' | 'unchanged';

type Agent = 'claude' | 'codex';

function bodyFor(agent: Agent): string {
  return agent === 'codex' ? `${CODEX_AGENT_LINE}\n\n${WORKFLOW_BODY}` : WORKFLOW_BODY;
}

/** SKILL.md: YAML frontmatter plus the scenario. The description is quoted: it contains colons. */
function renderSkill(agent: Agent): string {
  return [
    '---',
    `name: ${SKILL_NAME}`,
    `description: ${JSON.stringify(SKILL_DESCRIPTION)}`,
    '---',
    '',
    bodyFor(agent),
  ].join('\n');
}

function renderSection(): string {
  return `${AGENTS_SECTION_START}\n${bodyFor('codex').trimEnd()}\n${AGENTS_SECTION_END}`;
}

/** Puts `section` into `text`: replaces a marked section, or appends one. */
function mergeSection(text: string, section: string): string {
  const start = text.indexOf(AGENTS_SECTION_START);
  const end = text.indexOf(AGENTS_SECTION_END);
  const hasStart = start !== -1;
  const hasEnd = end !== -1;
  if (hasStart !== hasEnd || (hasStart && end < start)) {
    throw new Error(
      `AGENTS.md has a damaged ukazka section (markers ${AGENTS_SECTION_START} and ${AGENTS_SECTION_END} must both be present, in this order). Fix or remove them by hand.`,
    );
  }
  if (hasStart) {
    return text.slice(0, start) + section + text.slice(end + AGENTS_SECTION_END.length);
  }
  if (text.length === 0) return `${section}\n`;
  return `${text.replace(/\n*$/, '\n\n')}${section}\n`;
}

function linkError(path: string): Error {
  return new Error(
    `${path} is a symbolic link; ukazka init does not write through links. Replace it with a regular file or remove the link`,
  );
}

/** Refuses a path (and the folder it sits in, when `folder` is set) that is a symbolic link. */
async function assertNotLinked(path: string, folder?: string): Promise<void> {
  for (const candidate of folder ? [folder, path] : [path]) {
    const info = await lstat(candidate).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
      throw error;
    });
    if (info?.isSymbolicLink()) throw linkError(candidate);
  }
}

async function readIfExists(path: string): Promise<string | null> {
  return readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
}

/** Writes `content` unless the file already holds exactly it, and says what happened. */
async function writeIfChanged(path: string, content: string): Promise<Outcome> {
  await assertNotLinked(path);
  const current = await readIfExists(path);
  if (current === content) return 'unchanged';
  await mkdir(dirname(path), { recursive: true });
  try {
    // O_NOFOLLOW also covers a link put in place after the check above.
    await writeFile(path, content, {
      flag:
        constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | (constants.O_NOFOLLOW ?? 0),
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ELOOP') throw linkError(path);
    throw error;
  }
  return current === null ? 'created' : 'replaced';
}

async function writeSkill(path: string, agent: Agent): Promise<Outcome> {
  // The skill folder is ours alone, so a link there is as unwelcome as a link to the file.
  await assertNotLinked(path, dirname(path));
  return writeIfChanged(path, renderSkill(agent));
}

async function writeAgentsSection(path: string): Promise<Outcome> {
  await assertNotLinked(path);
  const current = (await readIfExists(path)) ?? '';
  const outcome = await writeIfChanged(path, mergeSection(current, renderSection()));
  // Merging a section into a file is an update of that file, not a replacement of it.
  return outcome === 'replaced' ? 'created' : outcome;
}

/**
 * Installs the agent scenario.
 * Project: a Claude skill in `.claude/skills/ukazka/` and a marked section in `AGENTS.md`.
 * Global: skills in `~/.claude/skills/ukazka/` and `~/.codex/skills/ukazka/`.
 */
export async function installAgentCommands(options: InstallOptions): Promise<InstallResult> {
  const result: InstallResult = { written: [], replaced: [], unchanged: [] };
  const base = options.global ? options.homeDir : options.root;
  const record = (path: string, outcome: Outcome) => {
    if (outcome === 'unchanged') {
      result.unchanged.push(path);
      return;
    }
    result.written.push(path);
    if (outcome === 'replaced') result.replaced.push(path);
  };

  if (!options.global) await ensureStorage(options.root);

  if (options.claude) {
    const path = join(base, '.claude', 'skills', SKILL_NAME, 'SKILL.md');
    record(path, await writeSkill(path, 'claude'));
  }
  if (options.codex && options.global) {
    const path = join(base, '.codex', 'skills', SKILL_NAME, 'SKILL.md');
    record(path, await writeSkill(path, 'codex'));
  }
  if (options.codex && !options.global) {
    const path = join(base, 'AGENTS.md');
    record(path, await writeAgentsSection(path));
  }
  return result;
}
