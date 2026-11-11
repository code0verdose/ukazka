import { VERSION } from '../shared';
import { CliUsageError } from './cli.errors';
import { parseFlags } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';
import type { CliContext } from './cli-context.types';
import { initCommand } from './init.command';
import { listCommand } from './list.command';
import { serveCommand } from './serve.command';
import { showCommand } from './show.command';
import { statusCommand } from './status.command';
import { askCommand, resolveCommand, startCommand } from './transition.command';
import { USAGE } from './usage.constant';

const COMMANDS: readonly CliCommandDefinition[] = [
  listCommand,
  showCommand,
  startCommand,
  resolveCommand,
  askCommand,
  statusCommand,
  serveCommand,
  initCommand,
];

/**
 * Runs one CLI invocation and returns the exit code: 0 success, 1 runtime error,
 * 2 wrong invocation. Output goes through the injected streams only.
 */
export async function runCli(argv: readonly string[], context: CliContext): Promise<number> {
  const [name, ...rest] = argv;
  if (name === undefined) {
    context.stderr.write(USAGE);
    return 2;
  }
  if (name === 'help' || name === '--help' || name === '-h') {
    context.stdout.write(USAGE);
    return 0;
  }
  if (name === '--version' || name === '-v') {
    context.stdout.write(`ukazka ${VERSION}\n`);
    return 0;
  }
  const command = COMMANDS.find((candidate) => candidate.name === name);
  if (!command) {
    context.stderr.write(`ukazka: unknown command "${name}"\n\n${USAGE}`);
    return 2;
  }
  try {
    const parsed = parseFlags(rest, command.options);
    if (parsed.values.help === true) {
      context.stdout.write(USAGE);
      return 0;
    }
    return await command.run(parsed, context);
  } catch (error) {
    if (error instanceof CliUsageError) {
      context.stderr.write(`ukazka: ${error.message}\n(ukazka --help покажет команды)\n`);
      return 2;
    }
    context.stderr.write(`ukazka: ${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}
