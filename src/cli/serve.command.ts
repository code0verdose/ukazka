import { startStandaloneServer } from '../core/standalone.server';
import { DEFAULT_PORT } from '../shared';
import { CliUsageError } from './cli.errors';
import { expectNoPositionals, resolveRoot, stringFlag } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';

function parsePort(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_PORT;
  const port = Number(raw);
  if (!/^\d+$/.test(raw) || port > 65535) throw new CliUsageError(`serve: "${raw}" is not a port`);
  return port;
}

/** Resolves when the signal aborts; never resolves without a signal. */
function untilAborted(signal: AbortSignal | undefined): Promise<void> {
  return new Promise<void>((resolve) => {
    if (!signal) return;
    if (signal.aborted) return resolve();
    signal.addEventListener('abort', () => resolve(), { once: true });
  });
}

export const serveCommand: CliCommandDefinition = {
  name: 'serve',
  options: { port: { type: 'string' } },
  async run(parsed, context) {
    expectNoPositionals(parsed, 'serve');
    const port = parsePort(stringFlag(parsed, 'port'));
    const root = resolveRoot(stringFlag(parsed, 'root'), context.cwd);
    const server = await startStandaloneServer({ root, port });
    context.stdout.write(`ukazka слушает ${server.url}\nкорень: ${root}\n`);
    await untilAborted(context.signal);
    await server.close();
    return 0;
  },
};
