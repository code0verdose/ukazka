import { type ParseArgsConfig } from 'node:util';
import type { CliContext } from './cli-context.types';
type OptionConfig = NonNullable<ParseArgsConfig['options']>;
type FlagValue = string | boolean | Array<string | boolean> | undefined;
export interface ParsedArgs {
    values: Record<string, FlagValue>;
    positionals: string[];
}
/** Flags every command accepts. */
export declare const COMMON_OPTIONS: {
    readonly root: {
        readonly type: 'string';
    };
    readonly agent: {
        readonly type: 'string';
    };
    readonly help: {
        readonly type: 'boolean';
        readonly short: 'h';
    };
};
/** parseArgs in strict mode; its errors become usage errors. */
export declare function parseFlags(args: string[], extra?: OptionConfig): ParsedArgs;
export declare function stringFlag(parsed: ParsedArgs, name: string): string | undefined;
/** Every value of a repeatable string flag, in the order given. */
export declare function stringListFlag(parsed: ParsedArgs, name: string): string[];
export declare function boolFlag(parsed: ParsedArgs, name: string): boolean;
/** Agent name: --agent, then UKAZKA_AGENT, then "claude" inside Claude Code, else "agent". */
export declare function resolveAgentName(flag: string | undefined, env: CliContext['env']): string;
/**
 * Project root: --root, else the nearest directory upwards holding a storage directory,
 * else the usual project root rule (the nearest `.git`).
 */
export declare function resolveRoot(flag: string | undefined, cwd: string): string;
/** The single positional argument as a note id. */
export declare function parseNoteId(positionals: readonly string[], command: string): number;
/** Rejects stray positionals for commands that take none. */
export declare function expectNoPositionals(parsed: ParsedArgs, command: string): void;
export {};
