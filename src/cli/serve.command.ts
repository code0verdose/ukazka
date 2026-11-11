import { startStandaloneServer } from '../core/standalone.server';
import { DEFAULT_PORT } from '../shared';
import { CliUsageError } from './cli.errors';
import { expectNoPositionals, resolveRoot, stringFlag, stringListFlag } from './cli-args.util';
import type { CliCommandDefinition } from './cli-command.types';

function parsePort(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_PORT;
  const port = Number(raw);
  if (!/^\d+$/.test(raw) || port > 65535) throw new CliUsageError(`serve: "${raw}" is not a port`);
  return port;
}

/** An origin as the browser writes it: scheme, host, optional port. Normalised, no trailing slash. */
function parseAllowedOrigin(raw: string): string {
  const fail = () =>
    new CliUsageError(`serve: --allow-origin "${raw}" is not an origin like http://localhost:5173`);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw fail();
  }
  const bare = url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password;
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !bare) throw fail();
  return url.origin;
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
  options: { port: { type: 'string' }, 'allow-origin': { type: 'string', multiple: true } },
  async run(parsed, context) {
    expectNoPositionals(parsed, 'serve');
    const port = parsePort(stringFlag(parsed, 'port'));
    const root = resolveRoot(stringFlag(parsed, 'root'), context.cwd);
    const allowedOrigins = [
      ...new Set(stringListFlag(parsed, 'allow-origin').map(parseAllowedOrigin)),
    ];
    const server = await startStandaloneServer({ root, port, allowedOrigins });
    const origins =
      allowedOrigins.length > 0
        ? `источники: ${[server.url, ...allowedOrigins].join(', ')}`
        : `источники: только собственный (${server.url}); страницам на других портах нужен --allow-origin <источник>`;
    context.stdout.write(`ukazka слушает ${server.url}\nкорень: ${root}\n${origins}\n`);
    await untilAborted(context.signal);
    await server.close();
    return 0;
  },
};
