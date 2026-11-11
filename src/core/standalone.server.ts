import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { DEFAULT_PORT } from '../shared';
import type { StandaloneServer, StandaloneServerOptions } from './handler.types';
import { createUkazkaHandler } from './http.middleware';

/** The only address the standalone server binds to. */
const LOOPBACK = '127.0.0.1';

/** Starts the handler as a server of its own. Listens on 127.0.0.1 only. */
export async function startStandaloneServer(
  options: StandaloneServerOptions,
): Promise<StandaloneServer> {
  const handler = createUkazkaHandler(options);
  const server = createServer((req, res) => handler.handle(req, res));

  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(options.port ?? DEFAULT_PORT, LOOPBACK, () => {
        server.off('error', reject);
        resolve();
      });
    });
  } catch (error) {
    await handler.close();
    throw error;
  }

  const port = (server.address() as AddressInfo).port;
  return {
    url: `http://${LOOPBACK}:${port}`,
    port,
    async close() {
      await handler.close();
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
