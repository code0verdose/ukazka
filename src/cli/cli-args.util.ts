import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { type ParseArgsConfig, parseArgs } from 'node:util';
import { findProjectRoot } from '../core/project-root.util';
import { STORAGE_DIR } from '../shared';
import { CliUsageError } from './cli.errors';
import type { CliContext } from './cli-context.types';

type OptionConfig = NonNullable<ParseArgsConfig['options']>;
type FlagValue = string | boolean | Array<string | boolean> | undefined;

export interface ParsedArgs {
  values: Record<string, FlagValue>;
  positionals: string[];
}

/** Flags every command accepts. */
export const COMMON_OPTIONS = {
  root: { type: 'string' },
  agent: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const satisfies OptionConfig;

/**
 * parseArgs refuses a value that starts with a dash after a separate flag ("-m '- fixed'").
 * Glue such values to the long flag ("--message=- fixed") before parsing.
 */
function glueDashedValues(args: string[], options: OptionConfig): string[] {
  const longNameOf = new Map<string, string>();
  for (const [name, config] of Object.entries(options)) {
    if (config.type !== 'string') continue;
    longNameOf.set(`--${name}`, name);
    if (config.short) longNameOf.set(`-${config.short}`, name);
  }
  const knownFlags = new Set<string>();
  for (const [name, config] of Object.entries(options)) {
    knownFlags.add(`--${name}`);
    if (config.short) knownFlags.add(`-${config.short}`);
  }
  const result: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (arg === '--') {
      result.push(...args.slice(i));
      break;
    }
    const name = longNameOf.get(arg);
    const next = args[i + 1];
    const nextIsFlag = next !== undefined && knownFlags.has(next.split('=', 1)[0] ?? next);
    if (name !== undefined && next?.startsWith('-') && !nextIsFlag) {
      result.push(`--${name}=${next}`);
      i += 1;
    } else {
      result.push(arg);
    }
  }
  return result;
}

/** parseArgs in strict mode; its errors become usage errors. */
export function parseFlags(args: string[], extra: OptionConfig = {}): ParsedArgs {
  const options = { ...COMMON_OPTIONS, ...extra };
  try {
    const { values, positionals } = parseArgs({
      args: glueDashedValues(args, options),
      options,
      allowPositionals: true,
      strict: true,
    });
    return { values: values as Record<string, FlagValue>, positionals };
  } catch (error) {
    throw new CliUsageError((error as Error).message);
  }
}

export function stringFlag(parsed: ParsedArgs, name: string): string | undefined {
  const value = parsed.values[name];
  return typeof value === 'string' ? value : undefined;
}

/** Every value of a repeatable string flag, in the order given. */
export function stringListFlag(parsed: ParsedArgs, name: string): string[] {
  const value = parsed.values[name];
  if (typeof value === 'string') return [value];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function boolFlag(parsed: ParsedArgs, name: string): boolean {
  return parsed.values[name] === true;
}

/** Agent name: --agent, then UKAZKA_AGENT, then "claude" inside Claude Code, else "agent". */
export function resolveAgentName(flag: string | undefined, env: CliContext['env']): string {
  const fromFlag = flag?.trim();
  if (fromFlag) return fromFlag;
  const fromEnv = env.UKAZKA_AGENT?.trim();
  if (fromEnv) return fromEnv;
  return env.CLAUDECODE ? 'claude' : 'agent';
}

/**
 * Project root: --root, else the nearest directory upwards holding a storage directory,
 * else the usual project root rule (the nearest `.git`).
 */
export function resolveRoot(flag: string | undefined, cwd: string): string {
  if (flag) return resolve(cwd, flag);
  let dir = resolve(cwd);
  for (;;) {
    if (existsSync(join(dir, STORAGE_DIR))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return findProjectRoot(cwd);
}

/** The single positional argument as a note id. */
export function parseNoteId(positionals: readonly string[], command: string): number {
  const [raw, ...rest] = positionals;
  if (raw === undefined) throw new CliUsageError(`${command}: note id is required`);
  if (rest.length > 0) throw new CliUsageError(`${command}: unexpected argument "${rest[0]}"`);
  const id = Number(raw.replace(/^#/, ''));
  if (!Number.isInteger(id) || id < 1)
    throw new CliUsageError(`${command}: "${raw}" is not a note id`);
  return id;
}

/** Rejects stray positionals for commands that take none. */
export function expectNoPositionals(parsed: ParsedArgs, command: string): void {
  if (parsed.positionals.length > 0) {
    throw new CliUsageError(`${command}: unexpected argument "${parsed.positionals[0]}"`);
  }
}
