import type { CliContext } from './cli-context.types';
/**
 * Runs one CLI invocation and returns the exit code: 0 success, 1 runtime error,
 * 2 wrong invocation. Output goes through the injected streams only.
 */
export declare function runCli(argv: readonly string[], context: CliContext): Promise<number>;
