import { EventEmitter } from 'node:events';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type IncomingMessage, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyAction, LIMITS, type Note, SERVER_LIMITS } from '../shared';
import type { UkazkaHandler, UkazkaHandlerOptions } from './handler.types';
import { createUkazkaHandler } from './http.middleware';
import { createNoteRepository } from './note.repository';
import { imageBytes, upload, validCreateInput } from './note-input.fixture';

/** The real timer, kept for waits that must not be affected by fake timers. */
const realSetTimeout = globalThis.setTimeout;

interface Reply {
  status: number;
  headers: IncomingMessage['headers'];
  text: string;
  // biome-ignore lint/suspicious/noExplicitAny: test helper, replies are inspected loosely
  json: () => any;
}

describe('ukazka http handler', () => {
  let root: string;
  let server: Server;
  let handler: UkazkaHandler;
  let port: number;
  let overlayFile: string;

  function call(
    path: string,
    init: { method?: string; headers?: Record<string, string>; body?: string | Buffer } = {},
  ): Promise<Reply> {
    return new Promise((resolve, reject) => {
      const req = request(
        { host: '127.0.0.1', port, path, method: init.method ?? 'GET', headers: init.headers },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            resolve({
              status: res.statusCode ?? 0,
              headers: res.headers,
              text,
              json: () => JSON.parse(text),
            });
          });
        },
      );
      req.on('error', reject);
      req.end(init.body);
    });
  }

  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    call(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });

  const createViaApi = async (overrides = {}) => {
    const reply = await post('/__ukazka/api/notes', { ...validCreateInput(), ...overrides });
    expect(reply.status).toBe(201);
    return reply.json().note as Note;
  };

  const repo = () => createNoteRepository({ root, onWarning: () => undefined });

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), 'ukazka-http-'));
    overlayFile = join(root, 'overlay-test.js');
    writeFileSync(overlayFile, 'console.log("overlay")');
    handler = createUkazkaHandler({ root, overlayFile });
    server = createServer((req, res) => handler.handle(req, res));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    port = (server.address() as AddressInfo).port;
  });

  afterEach(async () => {
    vi.useRealTimers();
    await handler.close();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    rmSync(root, { recursive: true, force: true });
  });

  describe('routing', () => {
    it('answers health', async () => {
      const reply = await call('/__ukazka/api/health');

      expect(reply.status).toBe(200);
      expect(reply.json()).toMatchObject({ name: 'ukazka' });
      expect(reply.headers['content-type']).toContain('application/json');
    });

    it('passes foreign paths on to next and answers 404 without it', async () => {
      const next = vi.fn();
      const passthrough = createUkazkaHandler({ root, overlayFile });
      const req = { url: '/app/page', headers: {} } as IncomingMessage;
      passthrough.handle(req, {} as never, next);
      await passthrough.close();
      expect(next).toHaveBeenCalledTimes(1);

      const reply = await call('/somewhere/else');
      expect(reply.status).toBe(404);
      const lookalike = await call('/__ukazkaX/api/health');
      expect(lookalike.status).toBe(404);
    });

    it('answers unknown routes inside the prefix with a json 404', async () => {
      const reply = await call('/__ukazka/api/nothing');

      expect(reply.status).toBe(404);
      expect(reply.json().error.code).toBe('not_found');
    });
  });

  describe('notes', () => {
    it('creates a note, stores it as a file and lists it', async () => {
      const note = await createViaApi();

      expect(note).toMatchObject({ id: 1, status: 'open' });
      expect(existsSync(join(root, '.ukazka', 'notes', '0001.json'))).toBe(true);
      const list = (await call('/__ukazka/api/notes')).json();
      expect(list.notes.map((n: Note) => n.id)).toEqual([1]);
    });

    it('rejects an invalid body and broken json with bad_request', async () => {
      const invalid = await post('/__ukazka/api/notes', { text: 'only text' });
      const broken = await post('/__ukazka/api/notes', '{ nope');
      const empty = await post('/__ukazka/api/notes', { ...validCreateInput(), text: '   ' });

      for (const reply of [invalid, broken, empty]) {
        expect(reply.status).toBe(400);
        expect(reply.json().error.code).toBe('bad_request');
      }
    });

    it('does not lose notes created at the same moment', async () => {
      const replies = await Promise.all(
        Array.from({ length: 12 }, () => post('/__ukazka/api/notes', validCreateInput())),
      );

      const ids = replies.map((reply) => reply.json().note.id as number).sort((a, b) => a - b);
      expect(ids).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    });

    it('applies a developer action and returns the updated note', async () => {
      const note = await createViaApi();

      const reply = await post(`/__ukazka/api/notes/${note.id}/actions`, {
        type: 'reply',
        text: 'one more thing',
      });

      expect(reply.status).toBe(200);
      expect(reply.json().note.thread.at(-1)).toMatchObject({
        kind: 'reply',
        text: 'one more thing',
      });
    });

    it('answers 409 for a transition the status does not allow', async () => {
      const note = await createViaApi();

      const reply = await post(`/__ukazka/api/notes/${note.id}/actions`, { type: 'accept' });

      expect(reply.status).toBe(409);
      expect(reply.json().error.code).toBe('invalid_transition');
    });

    it('answers 404 for a missing note and 404 for a non-numeric id', async () => {
      expect((await post('/__ukazka/api/notes/99/actions', { type: 'dismiss' })).status).toBe(404);
      expect((await post('/__ukazka/api/notes/abc/actions', { type: 'dismiss' })).status).toBe(404);
    });

    it('refuses an agent action sent over http and leaves the note alone', async () => {
      const note = await createViaApi();

      for (const body of [
        { type: 'start' },
        { type: 'resolve', text: 'done' },
        { type: 'ask', text: 'why?' },
      ]) {
        const reply = await post(`/__ukazka/api/notes/${note.id}/actions`, body);
        expect(reply.status).toBe(403);
        expect(reply.json().error.code).toBe('forbidden');
      }
      expect((await repo().get(note.id)).status).toBe('open');
      expect((await repo().get(note.id)).thread).toHaveLength(1);
    });

    it('lets the developer accept after the agent resolved it through the store', async () => {
      const note = await createViaApi();
      await repo().update(note.id, (n) =>
        applyAction(n, { type: 'resolve', text: 'fixed' }, { at: new Date().toISOString() }),
      );

      const reply = await post(`/__ukazka/api/notes/${note.id}/actions`, { type: 'accept' });

      expect(reply.status).toBe(200);
      expect(reply.json().note.status).toBe('done');
    });
  });

  describe('request protection', () => {
    it.each([
      'evil.example.com',
      'localhost.evil.com',
      '127.0.0.1.evil.com',
      'localhost:80@evil.com',
    ])('refuses Host "%s" with 403', async (host) => {
      const reply = await call('/__ukazka/api/health', { headers: { host } });

      expect(reply.status).toBe(403);
      expect(reply.json().error.code).toBe('forbidden');
    });

    it.each(['localhost:5173', '127.0.0.1:4747', '[::1]:5173', 'app.localhost:3000', 'localhost'])(
      'accepts Host "%s"',
      async (host) => {
        expect((await call('/__ukazka/api/health', { headers: { host } })).status).toBe(200);
      },
    );

    /** Replaces the running handler and server with ones built from `options`. */
    async function restart(options: Partial<UkazkaHandlerOptions>) {
      await handler.close();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      handler = createUkazkaHandler({ root, overlayFile, ...options });
      server = createServer((req, res) => handler.handle(req, res));
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      port = (server.address() as AddressInfo).port;
    }

    const own = () => `http://127.0.0.1:${port}`;

    it('refuses a write from a foreign or opaque origin and stores nothing', async () => {
      for (const origin of ['https://evil.example.com', 'null', 'http://localhost.evil.com']) {
        const reply = await post('/__ukazka/api/notes', validCreateInput(), { origin });
        expect(reply.status).toBe(403);
      }
      expect(await repo().list()).toEqual([]);
    });

    it('refuses another local port: only the own origin is trusted', async () => {
      for (const origin of [
        'http://localhost:5173',
        'http://127.0.0.1:9999',
        'https://127.0.0.1',
      ]) {
        const reply = await post('/__ukazka/api/notes', validCreateInput(), { origin });
        expect(reply.status).toBe(403);
        expect(reply.headers['access-control-allow-origin']).toBeUndefined();
      }
      expect(await repo().list()).toEqual([]);
    });

    it('accepts a write from its own origin and answers with CORS headers', async () => {
      const reply = await post('/__ukazka/api/notes', validCreateInput(), { origin: own() });

      expect(reply.status).toBe(201);
      expect(reply.headers['access-control-allow-origin']).toBe(own());
      expect(reply.headers.vary).toContain('Origin');
    });

    it('takes the own origin from the Host header of the request', async () => {
      const reply = await post('/__ukazka/api/notes', validCreateInput(), {
        host: 'localhost:5173',
        origin: 'http://localhost:5173',
      });

      expect(reply.status).toBe(201);
    });

    it('accepts an origin from allowedOrigins, and only that one', async () => {
      await restart({ allowedOrigins: ['http://localhost:5173/', 'https://app.localhost:8443'] });

      const listed = await post('/__ukazka/api/notes', validCreateInput(), {
        origin: 'http://localhost:5173',
      });
      const second = await call('/__ukazka/api/notes', {
        headers: { origin: 'https://app.localhost:8443' },
      });
      const other = await call('/__ukazka/api/notes', {
        headers: { origin: 'http://localhost:5174' },
      });

      expect(listed.status).toBe(201);
      expect(listed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(second.status).toBe(200);
      expect(other.status).toBe(403);
      expect(other.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('refuses a foreign origin on reads too, without CORS headers', async () => {
      for (const path of ['/__ukazka/api/notes', '/__ukazka/api/events', '/__ukazka/api/health']) {
        const reply = await call(path, { headers: { origin: 'https://evil.example.com' } });

        expect(reply.status).toBe(403);
        expect(reply.headers['access-control-allow-origin']).toBeUndefined();
      }
    });

    it('still serves reads with its own origin or with no origin', async () => {
      const variants: Array<Record<string, string>> = [{ origin: own() }, {}];
      for (const headers of variants) {
        expect((await call('/__ukazka/api/notes', { headers })).status).toBe(200);
      }
    });

    it('answers a preflight from an allowed origin and refuses a foreign one', async () => {
      await restart({ allowedOrigins: ['http://localhost:5173'] });
      const allowed = await call('/__ukazka/api/notes', {
        method: 'OPTIONS',
        headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'POST' },
      });
      const foreign = await call('/__ukazka/api/notes', {
        method: 'OPTIONS',
        headers: { origin: 'https://evil.example.com', 'access-control-request-method': 'POST' },
      });

      expect(allowed.status).toBe(204);
      expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(allowed.headers['access-control-allow-methods']).toContain('POST');
      expect(allowed.headers['access-control-allow-headers']?.toLowerCase()).toContain(
        'content-type',
      );
      expect(foreign.status).toBe(403);
    });

    it.each(['cross-site', 'same-site'])(
      'refuses Sec-Fetch-Site %s without an allowed origin, even with no Origin header',
      async (site) => {
        const read = await call('/__ukazka/api/notes', { headers: { 'sec-fetch-site': site } });
        const write = await post('/__ukazka/api/notes', validCreateInput(), {
          'sec-fetch-site': site,
        });

        expect(read.status).toBe(403);
        expect(write.status).toBe(403);
        expect(await repo().list()).toEqual([]);
      },
    );

    it.each(['same-origin', 'none'])('accepts Sec-Fetch-Site %s', async (site) => {
      const reply = await call('/__ukazka/api/notes', { headers: { 'sec-fetch-site': site } });

      expect(reply.status).toBe(200);
    });

    it('accepts a same-site request from an allowed origin', async () => {
      await restart({ allowedOrigins: ['http://localhost:5173'] });

      const reply = await post('/__ukazka/api/notes', validCreateInput(), {
        origin: 'http://localhost:5173',
        'sec-fetch-site': 'same-site',
      });

      expect(reply.status).toBe(201);
    });

    it.each([
      ['text/plain', 'text/plain'],
      ['a form', 'application/x-www-form-urlencoded'],
      ['a missing type', undefined],
    ])('answers a write with %s as 415 and stores nothing', async (_name, type) => {
      const headers: Record<string, string> = type ? { 'content-type': type } : {};
      const reply = await call('/__ukazka/api/notes', {
        method: 'POST',
        headers,
        body: JSON.stringify(validCreateInput()),
      });

      expect(reply.status).toBe(415);
      expect(reply.json().error.code).toBe('unsupported_media');
      expect(await repo().list()).toEqual([]);
    });

    it('accepts application/json with parameters and any letter case', async () => {
      const reply = await call('/__ukazka/api/notes', {
        method: 'POST',
        headers: { 'content-type': 'Application/JSON; charset=utf-8' },
        body: JSON.stringify(validCreateInput()),
      });

      expect(reply.status).toBe(201);
    });

    it('answers 413 for a json body over the limit', async () => {
      const reply = await post('/__ukazka/api/notes', {
        ...validCreateInput(),
        text: 'x'.repeat(LIMITS.jsonBytes + 10),
      });

      expect(reply.status).toBe(413);
      expect(reply.json().error.code).toBe('too_large');
      expect(await repo().list()).toEqual([]);
    });

    it('does not count attachment data against the json limit', async () => {
      const big = upload('png', 'image/png', 1024 * 1024);

      const reply = await post('/__ukazka/api/notes', {
        ...validCreateInput(),
        attachments: [big],
      });

      expect(reply.status).toBe(201);
    });

    it('answers 413 for an oversized attachment and 413 for too many', async () => {
      const huge = upload('png', 'image/png', LIMITS.attachmentBytes + 1);
      const tooBig = await post('/__ukazka/api/notes', {
        ...validCreateInput(),
        attachments: [huge],
      });
      const five = Array.from({ length: 5 }, () => upload('png'));
      const tooMany = await post('/__ukazka/api/notes', {
        ...validCreateInput(),
        attachments: five,
      });

      expect(tooBig.status).toBe(413);
      expect(tooMany.status).toBe(413);
      expect(await repo().list()).toEqual([]);
    });

    it('answers 415 when the content is not an image whatever the mime says, with nothing stored', async () => {
      const reply = await post('/__ukazka/api/notes', {
        ...validCreateInput(),
        attachments: [upload('text', 'image/png')],
      });

      expect(reply.status).toBe(415);
      expect(reply.json().error.code).toBe('unsupported_media');
      expect(await repo().list()).toEqual([]);
    });
  });

  describe('attachments', () => {
    it('stores an image, numbers it across messages and serves it with nosniff', async () => {
      const note = await createViaApi({
        attachments: [upload('png'), upload('jpeg', 'image/png')],
      });
      expect(note.thread[0]?.attachments?.map((a) => a.file)).toEqual(['1-1.png', '1-2.jpg']);

      const reply = await post(`/__ukazka/api/notes/${note.id}/actions`, {
        type: 'reply',
        text: 'see this',
        attachments: [upload('gif')],
      });
      expect(reply.json().note.thread[1].attachments[0].file).toBe('1-3.gif');

      const served = await call('/__ukazka/api/attachments/1-2.jpg');
      expect(served.status).toBe(200);
      expect(served.headers['content-type']).toBe('image/jpeg');
      expect(served.headers['x-content-type-options']).toBe('nosniff');
      expect(served.text.length).toBe(imageBytes('jpeg').length);
    });

    it('removes saved files when the action turns out to be invalid', async () => {
      const note = await createViaApi();

      const reply = await post(`/__ukazka/api/notes/${note.id}/actions`, {
        type: 'reopen',
        text: 'again',
        attachments: [upload('png')],
      });

      expect(reply.status).toBe(409);
      expect(existsSync(join(root, '.ukazka', 'attachments', '1-1.png'))).toBe(false);
    });

    it('refuses names outside the generated pattern, including traversal', async () => {
      await createViaApi({ attachments: [upload('png')] });
      const attempts = [
        '..%2F..%2Fnotes%2F0001.json',
        '..%2F1-1.png',
        '%2e%2e%2f1-1.png',
        '1-1.svg',
        '1-1.PNG',
        'x',
      ];

      for (const name of attempts) {
        const reply = await call(`/__ukazka/api/attachments/${name}`);
        expect(reply.status, name).toBe(404);
      }
      expect((await call('/__ukazka/api/attachments/9-9.png')).status).toBe(404);
      expect((await call('/__ukazka/api/attachments/%E0%A4%A')).status).toBe(404);
    });
  });

  describe('forwarded requests', () => {
    const FORWARDING_HEADERS = [
      'X-Forwarded-For',
      'X-Forwarded-Host',
      'X-Forwarded-Proto',
      'Forwarded',
      'Via',
      'X-Real-IP',
      'CF-Connecting-IP',
      'True-Client-IP',
    ];

    it.each(FORWARDING_HEADERS)('refuses a request carrying %s with 403', async (name) => {
      const reply = await call('/__ukazka/api/notes', {
        headers: { host: 'localhost:5173', [name]: '203.0.113.9' },
      });

      expect(reply.status).toBe(403);
      expect(reply.json().error.code).toBe('forbidden');
      expect(await repo().list()).toEqual([]);
    });

    it('refuses a write that carries a forwarding header and stores nothing', async () => {
      const reply = await post('/__ukazka/api/notes', validCreateInput(), { via: '1.1 tunnel' });

      expect(reply.status).toBe(403);
      expect(await repo().list()).toEqual([]);
    });

    it('reports the refusal once, however many forwarded requests come', async () => {
      const onForwardedRequest = vi.fn();
      const watched = createUkazkaHandler({ root, overlayFile, onForwardedRequest });
      const forwarded = () =>
        new Promise<number>((resolve) => {
          const res = {
            statusCode: 200,
            headersSent: false,
            setHeader: () => undefined,
            end: () => resolve(res.statusCode),
          };
          const req = {
            url: '/__ukazka/api/health',
            method: 'GET',
            headers: { host: 'localhost', 'x-forwarded-for': '203.0.113.9' },
            socket: { remoteAddress: '127.0.0.1' },
          };
          watched.handle(req as unknown as IncomingMessage, res as never);
        });

      expect(await forwarded()).toBe(403);
      expect(await forwarded()).toBe(403);
      await watched.close();

      expect(onForwardedRequest).toHaveBeenCalledTimes(1);
    });

    it('does not report a refused remote address as a forwarded request', async () => {
      const onForwardedRequest = vi.fn();
      const watched = createUkazkaHandler({ root, overlayFile, onForwardedRequest });
      await new Promise<void>((resolve) => {
        const res = {
          statusCode: 200,
          headersSent: false,
          setHeader: () => undefined,
          end: resolve,
        };
        const req = {
          url: '/__ukazka/api/health',
          method: 'GET',
          headers: { host: 'localhost', via: '1.1 x' },
          socket: { remoteAddress: '10.0.0.5' },
        };
        watched.handle(req as unknown as IncomingMessage, res as never);
      });
      await watched.close();

      expect(onForwardedRequest).not.toHaveBeenCalled();
    });
  });

  describe('remote address', () => {
    /** Runs the handler on a fake connection that comes from `remoteAddress`. */
    function callFrom(remoteAddress: string | undefined, host = 'localhost:5173') {
      return new Promise<{ status: number; body: string }>((resolve) => {
        const headers: Record<string, string> = {};
        const res = {
          statusCode: 200,
          headersSent: false,
          setHeader: (name: string, value: string) => {
            headers[name.toLowerCase()] = String(value);
          },
          end: (body?: string) => resolve({ status: res.statusCode, body: body ?? '' }),
        };
        const req = {
          url: '/__ukazka/api/notes',
          method: 'GET',
          headers: { host },
          socket: { remoteAddress },
        };
        handler.handle(req as unknown as IncomingMessage, res as never);
      });
    }

    it.each(['192.168.1.20', '10.0.0.5', '::ffff:192.168.1.20', 'fe80::1', undefined])(
      'refuses a connection from %s with 403 whatever the Host says',
      async (address) => {
        const reply = await callFrom(address, 'localhost:5173');

        expect(reply.status).toBe(403);
        expect(JSON.parse(reply.body).error.code).toBe('forbidden');
        expect(await repo().list()).toEqual([]);
      },
    );

    it.each(['127.0.0.1', '::1', '::ffff:127.0.0.1'])(
      'serves a connection from %s',
      async (address) => {
        expect((await callFrom(address)).status).toBe(200);
      },
    );
  });

  describe('body slots', () => {
    /** Starts a POST that announces a body and then stalls, holding a body slot. */
    function stall() {
      const req = request({
        host: '127.0.0.1',
        port,
        path: '/__ukazka/api/notes',
        method: 'POST',
        headers: { 'content-type': 'application/json', 'content-length': '1000' },
      });
      req.on('error', () => undefined);
      req.write('{"text":');
      return req;
    }

    it('lets a fifth body wait for a place instead of refusing it', async () => {
      const stalled = Array.from({ length: SERVER_LIMITS.concurrentBodies }, stall);
      await new Promise((resolve) => setTimeout(resolve, 150));

      let answered = false;
      const waiting = post('/__ukazka/api/notes', validCreateInput()).then((reply) => {
        answered = true;
        return reply;
      });
      const read = await call('/__ukazka/api/notes');
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(read.status).toBe(200);
      expect(answered).toBe(false);

      stalled[0]?.destroy();
      expect((await waiting).status).toBe(201);
      for (const req of stalled) req.destroy();
    });

    it('answers 503 once the places and the waiting line are both full', async () => {
      const stalled = Array.from({ length: SERVER_LIMITS.concurrentBodies }, stall);
      await new Promise((resolve) => setTimeout(resolve, 150));
      const line = Array.from({ length: SERVER_LIMITS.bodyQueue }, () =>
        post('/__ukazka/api/notes', validCreateInput()),
      );
      await new Promise((resolve) => setTimeout(resolve, 300));

      const refused = await post('/__ukazka/api/notes', validCreateInput());

      expect(refused.status).toBe(503);
      expect(refused.json().error.code).toBe('internal');
      for (const req of stalled) req.destroy();
      const answered = await Promise.all(line);
      expect(answered.map((reply) => reply.status)).toEqual(line.map(() => 201));
      expect((await post('/__ukazka/api/notes', validCreateInput())).status).toBe(201);
    });

    it('answers 408 when the body does not arrive in time', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const req = stall();
      const reply = new Promise<number>((resolve) => {
        req.on('response', (res) => {
          res.resume();
          resolve(res.statusCode ?? 0);
        });
      });
      await new Promise((resolve) => realSetTimeout(resolve, 150));
      await vi.advanceTimersByTimeAsync(SERVER_LIMITS.bodyReadMs + 100);
      vi.useRealTimers();

      expect(await reply).toBe(408);
      req.destroy();
    });
  });

  describe('attachment that is a symbolic link', () => {
    it('answers 404 and does not serve the foreign file', async () => {
      const outside = join(root, 'outside.png');
      writeFileSync(outside, imageBytes('png'));
      mkdirSync(join(root, '.ukazka', 'attachments'), { recursive: true });
      symlinkSync(outside, join(root, '.ukazka', 'attachments', '1-1.png'));
      const written: string[] = [];
      const stderr = vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
        written.push(String(chunk));
        return true;
      });

      let first: Reply;
      let second: Reply;
      try {
        first = await call('/__ukazka/api/attachments/1-1.png');
        second = await call('/__ukazka/api/attachments/1-1.png');
      } finally {
        stderr.mockRestore();
      }

      expect(first.status).toBe(404);
      expect(second.status).toBe(404);
      expect(written.filter((line) => line.includes('1-1.png'))).toHaveLength(1);
    });
  });

  describe('storage that is a symbolic link', () => {
    it('answers 403 and writes nothing through the link', async () => {
      const elsewhere = mkdtempSync(join(tmpdir(), 'ukazka-http-target-'));
      symlinkSync(elsewhere, join(root, '.ukazka'));
      try {
        const list = await call('/__ukazka/api/notes');
        const create = await post('/__ukazka/api/notes', validCreateInput());
        const file = await call('/__ukazka/api/attachments/1-1.png');
        const events = await call('/__ukazka/api/events');

        expect(list.status).toBe(403);
        expect(list.json().error.message).toMatch(/symbolic link/);
        expect(create.status).toBe(403);
        expect(file.status).toBe(403);
        expect(events.status).toBe(403);
        expect(readdirSync(elsewhere)).toEqual([]);
      } finally {
        rmSync(elsewhere, { recursive: true, force: true });
      }
    });
  });

  describe('unexpected errors', () => {
    it('answers a generic 500 and writes the stack to the warning output', async () => {
      const written: string[] = [];
      const stderr = vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
        written.push(String(chunk));
        return true;
      });
      // The first clock read of a create request is our own code, so the error has a stack.
      const clock = vi.spyOn(Date.prototype, 'toISOString').mockImplementationOnce(() => {
        throw new Error('clock exploded');
      });

      let reply: Reply;
      try {
        reply = await post('/__ukazka/api/notes', validCreateInput());
      } finally {
        clock.mockRestore();
        stderr.mockRestore();
      }

      expect(reply.status).toBe(500);
      expect(reply.json().error).toEqual({ code: 'internal', message: 'Internal error' });
      const warning = written.join('');
      expect(warning).toContain('clock exploded');
      expect(warning).toMatch(/\n\s+at .*http\.middleware/);
    });
  });

  describe('overlay bundle', () => {
    it('serves the bundle without caching', async () => {
      const reply = await call('/__ukazka/overlay.js');

      expect(reply.status).toBe(200);
      expect(reply.headers['cache-control']).toBe('no-store');
      expect(reply.headers['content-type']).toContain('javascript');
      expect(reply.text).toBe(readFileSync(overlayFile, 'utf8'));
    });

    it('explains how to build it when the file is missing', async () => {
      rmSync(overlayFile);

      const reply = await call('/__ukazka/overlay.js');

      expect(reply.status).toBe(404);
      expect(reply.json().error.message).toMatch(/pnpm build/);
    });
  });

  describe('event stream', () => {
    function openStream(headers: Record<string, string> = {}) {
      return new Promise<{ res: IncomingMessage; chunks: string[]; ended: Promise<void> }>(
        (resolve, reject) => {
          const req = request(
            { host: '127.0.0.1', port, path: '/__ukazka/api/events', headers },
            (res) => {
              const chunks: string[] = [];
              res.setEncoding('utf8');
              res.on('data', (chunk: string) => chunks.push(chunk));
              const ended = new Promise<void>((done) => res.on('end', done));
              resolve({ res, chunks, ended });
            },
          );
          req.on('error', reject);
          req.end();
        },
      );
    }

    const waitFor = async (check: () => boolean, ms = 3000) => {
      const start = Date.now();
      while (!check()) {
        if (Date.now() - start > ms) throw new Error('timed out');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };

    it('streams events with the right headers', async () => {
      const { res, chunks } = await openStream();

      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toContain('text/event-stream');
      expect(res.headers['cache-control']).toContain('no-cache');
      await waitFor(() => chunks.join('').includes(': connected'));
    });

    it('delivers a change made by a separate store instance (the CLI case)', async () => {
      const note = await createViaApi();
      const { chunks } = await openStream();
      await waitFor(() => chunks.join('').includes(': connected'));

      await createNoteRepository({ root, onWarning: () => undefined }).update(note.id, (n) =>
        applyAction(n, { type: 'start' }, { at: new Date().toISOString(), agent: 'claude' }),
      );
      await waitFor(() => chunks.join('').includes('"status":"in_progress"'));

      const events = chunks
        .join('')
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => JSON.parse(line.slice(6)));
      // The snapshot first, then the change.
      expect(events.map((e) => e.note.status)).toEqual(['open', 'in_progress']);
      expect(events[1]).toMatchObject({ type: 'upsert', note: { id: note.id } });
    });

    it('sends the current state of every note right after the connected line', async () => {
      const first = await createViaApi();
      const second = await createViaApi();

      const { chunks } = await openStream();
      await waitFor(() => (chunks.join('').match(/event: note/g) ?? []).length >= 2);

      const text = chunks.join('');
      expect(text.startsWith(': connected\n\n')).toBe(true);
      const events = text
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => JSON.parse(line.slice(6)));
      expect(events).toMatchObject([
        { type: 'upsert', note: { id: first.id } },
        { type: 'upsert', note: { id: second.id } },
      ]);
    });

    it('sends a heartbeat comment every 25 seconds', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { chunks } = await openStream();
      await waitFor(() => chunks.join('').includes(': connected'));
      expect(chunks.join('')).not.toContain(': ping');

      vi.advanceTimersByTime(25_000);

      await waitFor(() => chunks.join('').includes(': ping'));
    });

    it('ends open streams when the handler is closed', async () => {
      const { chunks, ended } = await openStream();
      await waitFor(() => chunks.join('').includes(': connected'));

      await handler.close();

      await ended;
    });

    it('answers 503 beyond 32 open streams and serves again once one closes', async () => {
      const open: Array<Awaited<ReturnType<typeof openStream>>> = [];
      for (let i = 0; i < SERVER_LIMITS.eventStreams; i += 1) open.push(await openStream());
      expect(open.every((stream) => stream.res.statusCode === 200)).toBe(true);

      const extra = await openStream();
      expect(extra.res.statusCode).toBe(503);
      expect((await call('/__ukazka/api/health')).status).toBe(200);

      open[0]?.res.destroy();
      const start = Date.now();
      let again = await openStream();
      while (again.res.statusCode !== 200 && Date.now() - start < 3000) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        again = await openStream();
      }
      expect(again.res.statusCode).toBe(200);
      for (const stream of [...open, again]) stream.res.destroy();
    });

    it('leaves nothing behind when the client goes away while the service is starting', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const req = Object.assign(new EventEmitter(), {
        url: '/__ukazka/api/events',
        method: 'GET',
        headers: { host: 'localhost:5173' },
        socket: { remoteAddress: '127.0.0.1' },
        destroyed: false,
      });
      const res = Object.assign(new EventEmitter(), {
        headersSent: false,
        statusCode: 200,
        setHeader: vi.fn(),
        writeHead: vi.fn(),
        write: vi.fn(),
        end: vi.fn(),
      });

      // The first await inside the route is the start of the service; the client leaves there.
      handler.handle(req as unknown as IncomingMessage, res as never);
      req.destroyed = true;
      req.emit('close');
      res.emit('close');
      await new Promise((resolve) => setTimeout(resolve, 100));
      vi.advanceTimersByTime(60_000);

      expect(res.write).not.toHaveBeenCalled();
      expect(res.writeHead).not.toHaveBeenCalled();
      await handler.close();
      expect(res.end).not.toHaveBeenCalled();
    });

    it('refuses a foreign host on the stream too', async () => {
      const reply = await call('/__ukazka/api/events', { headers: { host: 'evil.example.com' } });

      expect(reply.status).toBe(403);
    });
  });
});
