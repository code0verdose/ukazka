import type { ParseArgsConfig } from 'node:util';
import type { ParsedArgs } from './cli-args.util';
import type { CliContext } from './cli-context.types';
/** A CLI command: its own flags and the function that runs it. `run` returns the exit code. */
export interface CliCommandDefinition {
    name: string;
    /** Flags on top of the common ones. */
    options?: NonNullable<ParseArgsConfig['options']>;
    run(parsed: ParsedArgs, context: CliContext): Promise<number>;
}
