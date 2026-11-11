import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  API_PREFIX,
  type Attachment,
  applyAction,
  createNote,
  LIMITS,
  type NoteEvent,
  SERVER_LIMITS,
  UkazkaError,
  VERSION,
} from '../shared';
import { createAttachmentRepository, nextAttachmentIndex } from './attachment.repository';
import { decodeAttachments } from './attachment-decode.util';
import type { UkazkaHandler, UkazkaHandlerOptions } from './handler.types';
import {
  isForwardedRequest,
  isJsonContentType,
  isLocalHostHeader,
  isLoopbackAddress,
  MAX_BODY_BYTES,
  normalizeOrigin,
  parseJson,
  parseLocalHost,
  RequestLimitError,
  readBody,
  sendError,
  sendJson,
} from './http-request.util';
import { createNoteRepository } from './note.repository';
import { createNoteEventsService } from './note-events.service';
import { parseCreateNoteInput, parseUserAction } from './note-validation.util';
import { defaultOverlayFile } from './overlay-file.util';
import { assertStorageNotLinked } from './storage.util';
import { sweepStorage } from './storage-sweep.util';

/** Interval of the comment line that keeps idle event streams open. */
export const SSE_HEARTBEAT_MS = 25_000;

const CONTENT_TYPE_BY_EXT: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

function isInsidePrefix(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.split('?', 1)[0] ?? '';
  return path === API_PREFIX || path.startsWith(`${API_PREFIX}/`);
}

/** The stack when there is one: a bare message does not say where an unexpected failure came from. */
function describeFailure(error: unknown): string {
  return error instanceof Error ? (error.stack ?? String(error)) : String(error);
}

function notFound(): never {
  throw new UkazkaError('not_found', 'No such route');
}

/**
 * Connect-style handler for everything under API_PREFIX: notes API, event stream,
 * overlay bundle and attachment files.
 */
export function createUkazkaHandler(options: UkazkaHandlerOptions): UkazkaHandler {
  const { root } = options;
  const overlayFile = options.overlayFile ?? defaultOverlayFile();
  const warn = (message: string) => process.stderr.write(`ukazka: ${message}\n`);
  const notes = createNoteRepository({ root, onWarning: warn });
  const attachments = createAttachmentRepository(root);
  const events = createNoteEventsService({ root, onWarning: warn });
  const streams = new Set<ServerResponse>();
  // Leftovers of writes that crashed in an earlier run; failing to clean up is not worth a stop.
  void sweepStorage(root).catch((error: unknown) =>
    warn(`cleanup failed: ${describeFailure(error)}`),
  );

  let forwardedReported = false;
  /** Tells the host once that a relayed request was refused; repeating it would only be noise. */
  function reportForwarded(): void {
    if (forwardedReported) return;
    forwardedReported = true;
    const notify =
      options.onForwardedRequest ??
      (() =>
        warn(
          'refused a request relayed by a tunnel or proxy; ukazka only works on this machine directly',
        ));
    notify();
  }

  let closed = false;
  let openStreams = 0;
  let activeBodies = 0;
  const waiting: Array<() => void> = [];
  const allowedOrigins = new Set(
    (options.allowedOrigins ?? []).flatMap((value) => {
      const origin = normalizeOrigin(value);
      return origin ? [origin] : [];
    }),
  );

  /** The handler's own origin is built from the request; any other must be listed. */
  function isAllowedOrigin(req: IncomingMessage, origin: string): boolean {
    const normalized = normalizeOrigin(origin);
    if (normalized === null) return false;
    const scheme = (req.socket as { encrypted?: boolean }).encrypted ? 'https' : 'http';
    // Built from the checked parts of Host, never from the raw header.
    const host = parseLocalHost(req.headers.host);
    const own =
      host && normalizeOrigin(`${scheme}://${host.hostname}${host.port ? `:${host.port}` : ''}`);
    return normalized === own || allowedOrigins.has(normalized);
  }

  /**
   * At most SERVER_LIMITS.concurrentBodies requests with a body are in progress at once; the next
   * ones wait their turn (a burst of notes still goes through) and, when even the queue is full,
   * get 503. A place passes straight to the next waiter, so the count never dips in between.
   */
  async function withBodySlot(req: IncomingMessage, task: () => Promise<void>): Promise<void> {
    if (activeBodies >= SERVER_LIMITS.concurrentBodies) {
      if (waiting.length >= SERVER_LIMITS.bodyQueue) {
        throw new RequestLimitError(503, 'internal', 'Too many requests in progress; try again');
      }
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      activeBodies += 1;
    }
    try {
      if (!req.destroyed) await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else activeBodies -= 1;
    }
  }

  async function readJsonBody(req: IncomingMessage): Promise<{ raw: Buffer; value: unknown }> {
    const raw = await readBody(req, MAX_BODY_BYTES);
    return { raw, value: parseJson(raw) };
  }

  /** JSON size without the attachment payloads must stay under LIMITS.jsonBytes. */
  function assertJsonSize(raw: Buffer, uploads: ReadonlyArray<{ dataBase64: string }> | undefined) {
    const payload = (uploads ?? []).reduce((sum, item) => sum + item.dataBase64.length, 0);
    if (raw.length - payload > LIMITS.jsonBytes) {
      throw new UkazkaError('too_large', `JSON body is larger than ${LIMITS.jsonBytes} bytes`);
    }
  }

  function createNoteRoute(req: IncomingMessage, res: ServerResponse): Promise<void> {
    return withBodySlot(req, () => createNoteBody(req, res));
  }

  async function createNoteBody(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const { raw, value } = await readJsonBody(req);
    const input = parseCreateNoteInput(value);
    assertJsonSize(raw, input.attachments);
    const images = decodeAttachments(input.attachments);
    const at = new Date().toISOString();
    const note = await notes.create(async (id) => {
      const saved = await attachments.save(id, 1, images);
      try {
        return createNote(id, input, { at, attachments: saved });
      } catch (error) {
        await attachments.remove(saved.map((item) => item.file));
        throw error;
      }
    });
    sendJson(res, 201, { note });
  }

  function actionRoute(req: IncomingMessage, res: ServerResponse, id: number): Promise<void> {
    return withBodySlot(req, () => actionBody(req, res, id));
  }

  async function actionBody(req: IncomingMessage, res: ServerResponse, id: number): Promise<void> {
    const { raw, value } = await readJsonBody(req);
    const action = parseUserAction(value);
    const uploads = 'attachments' in action ? action.attachments : undefined;
    assertJsonSize(raw, uploads);
    const images = decodeAttachments(uploads);
    const at = new Date().toISOString();
    const note = await notes.update(id, async (current) => {
      const saved: Attachment[] = await attachments.save(id, nextAttachmentIndex(current), images);
      try {
        return applyAction(current, action, { at, attachments: saved });
      } catch (error) {
        await attachments.remove(saved.map((item) => item.file));
        throw error;
      }
    });
    sendJson(res, 200, { note });
  }

  async function overlayRoute(res: ServerResponse): Promise<void> {
    let bundle: Buffer;
    try {
      bundle = await readFile(overlayFile);
    } catch {
      throw new UkazkaError(
        'not_found',
        `Overlay bundle not found at ${overlayFile}. Run "pnpm build" first.`,
      );
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Length', bundle.length);
    res.end(bundle);
  }

  async function attachmentRoute(res: ServerResponse, encodedName: string): Promise<void> {
    let name: string;
    try {
      name = decodeURIComponent(encodedName);
    } catch {
      return notFound();
    }
    if (!attachments.isValidName(name)) return notFound();
    await assertStorageNotLinked(root);
    let bytes: Buffer;
    try {
      bytes = await readFile(attachments.pathOf(name));
    } catch {
      return notFound();
    }
    res.statusCode = 200;
    res.setHeader(
      'Content-Type',
      CONTENT_TYPE_BY_EXT[name.slice(name.lastIndexOf('.') + 1)] ?? 'application/octet-stream',
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', 'private, max-age=60');
    res.setHeader('Content-Length', bytes.length);
    res.end(bytes);
  }

  async function eventsRoute(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let unsubscribe: (() => void) | null = null;
    let heartbeat: NodeJS.Timeout | null = null;
    let released = false;
    if (openStreams >= SERVER_LIMITS.eventStreams) {
      throw new RequestLimitError(503, 'internal', 'Too many open event streams');
    }
    openStreams += 1;
    const release = () => {
      if (released) return;
      released = true;
      openStreams -= 1;
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
      streams.delete(res);
    };
    // Listen for the client leaving before the first await: it may leave while the service starts.
    req.once('close', release);
    res.once('close', release);

    await events.ensureStarted();
    if (closed) return notFound();
    if (released || req.destroyed) return;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(': connected\n\n');
    streams.add(res);
    heartbeat = setInterval(() => res.write(': ping\n\n'), SSE_HEARTBEAT_MS);
    heartbeat.unref();
    // The snapshot of the current notes goes out first, then live changes follow.
    const stop = await events.subscribeWithSnapshot((event: NoteEvent) => {
      res.write(`event: note\ndata: ${JSON.stringify(event)}\n\n`);
    });
    unsubscribe = stop;
    if (released) stop();
  }

  async function dispatch(req: IncomingMessage, res: ServerResponse): Promise<void> {
    // The connection must come from this machine; the Host header says nothing about that.
    if (!isLoopbackAddress(req.socket?.remoteAddress)) {
      throw new UkazkaError('forbidden', 'Only requests from this machine are accepted');
    }
    // A tunnel or proxy connects from this machine, so the address above cannot tell its
    // internet clients apart from local ones. The headers it adds can.
    if (isForwardedRequest(req.headers)) {
      reportForwarded();
      throw new UkazkaError(
        'forbidden',
        'Forwarded requests are not accepted; ukazka does not work through a tunnel or proxy',
      );
    }
    if (!isLocalHostHeader(req.headers.host)) {
      throw new UkazkaError('forbidden', 'Host is not allowed');
    }
    const origin = req.headers.origin;
    const originAllowed = origin !== undefined && isAllowedOrigin(req, origin);
    if (originAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    const method = req.method ?? 'GET';
    if (origin !== undefined && !originAllowed) {
      throw new UkazkaError('forbidden', 'Origin is not allowed');
    }
    // A request without Origin (an image tag, a no-cors fetch) still says where it comes from.
    const site = req.headers['sec-fetch-site'];
    if ((site === 'cross-site' || site === 'same-site') && !originAllowed) {
      throw new UkazkaError('forbidden', 'Cross-site requests are not allowed');
    }
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
      res.end();
      return;
    }

    if (method !== 'GET' && method !== 'HEAD' && !isJsonContentType(req.headers['content-type'])) {
      throw new UkazkaError('unsupported_media', 'Content-Type must be application/json');
    }

    const url = new URL(req.url ?? '/', 'http://localhost');
    const route = url.pathname.slice(API_PREFIX.length) || '/';

    if (method === 'GET') {
      if (route === '/overlay.js') return overlayRoute(res);
      if (route === '/api/health') return sendJson(res, 200, { name: 'ukazka', version: VERSION });
      if (route === '/api/notes') return sendJson(res, 200, { notes: await notes.list() });
      if (route === '/api/events') return eventsRoute(req, res);
      const file = /^\/api\/attachments\/([^/]+)$/.exec(route);
      if (file?.[1]) return attachmentRoute(res, file[1]);
    } else if (method === 'POST') {
      if (route === '/api/notes') return createNoteRoute(req, res);
      const action = /^\/api\/notes\/(\d+)\/actions$/.exec(route);
      if (action?.[1]) return actionRoute(req, res, Number(action[1]));
    }
    return notFound();
  }

  return {
    handle(req, res, next) {
      if (!isInsidePrefix(req.url)) {
        if (next) return next();
        res.statusCode = 404;
        res.end();
        return;
      }
      dispatch(req, res).catch((error: unknown) => {
        // A client that went away mid-request has nobody to answer and nothing worth a warning.
        const gone =
          res.destroyed ||
          req.socket?.destroyed === true ||
          (error as NodeJS.ErrnoException | undefined)?.code === 'ECONNRESET';
        if (gone && !(error instanceof UkazkaError)) return;
        sendError(res, error, (e) => warn(describeFailure(e)));
      });
    },
    async close() {
      closed = true;
      for (const stream of streams) stream.end();
      streams.clear();
      await events.close();
    },
  };
}
