import { mkdtempSync, rmSync } from 'node:fs';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { StandaloneServer } from './handler.types';
import { startStandaloneServer } from './standalone.server';

describe('standalone server', () => {
  let root: string;
  let server: StandaloneServer | null;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-standalone-'));
    server = null;
  });

  afterEach(async () => {
    await server?.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('serves the api on the loopback address', async () => {
    server = await startStandaloneServer({ root, port: 0 });

    expect(server.url).toBe(`http://127.0.0.1:${server.port}`);
    const reply = await fetch(`${server.url}/__ukazka/api/health`);
    expect(reply.status).toBe(200);
  });

  it("is unreachable through the machine's external address", async () => {
    const external = Object.values(networkInterfaces())
      .flat()
      .find((entry) => entry?.family === 'IPv4' && !entry.internal)?.address;
    if (!external) return; // no external interface on this machine, nothing to probe
    server = await startStandaloneServer({ root, port: 0 });

    await expect(fetch(`http://${external}:${server.port}/__ukazka/api/health`)).rejects.toThrow();
  });

  it('stops answering after close', async () => {
    server = await startStandaloneServer({ root, port: 0 });
    const { url } = server;
    await server.close();
    server = null;

    await expect(fetch(`${url}/__ukazka/api/health`)).rejects.toThrow();
  });

  it('rejects when the port is taken', async () => {
    server = await startStandaloneServer({ root, port: 0 });

    await expect(startStandaloneServer({ root, port: server.port })).rejects.toThrow(/EADDRINUSE/);
  });

  it('closes even with an open event stream', async () => {
    server = await startStandaloneServer({ root, port: 0 });
    const controller = new AbortController();
    const reply = await fetch(`${server.url}/__ukazka/api/events`, { signal: controller.signal });
    expect(reply.status).toBe(200);

    await server.close();
    server = null;
    controller.abort();
  });
});
