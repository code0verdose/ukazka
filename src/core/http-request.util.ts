import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  type ApiErrorBody,
  type ApiErrorCode,
  LIMITS,
  LOCAL_HOSTNAME_PATTERN,
  NoteValidationError,
  SERVER_LIMITS,
  UkazkaError,
} from '../shared';

export const STATUS_BY_CODE: Readonly<Record<ApiErrorCode, number>> = {
  bad_request: 400,
  forbidden: 403,
  not_found: 404,
  invalid_transition: 409,
  too_large: 413,
  unsupported_media: 415,
  internal: 500,
};

/** A refusal with its own HTTP status, for limits that have no code of their own in the API. */
export class RequestLimitError extends UkazkaError {
  readonly status: number;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(code, message);
    this.status = status;
  }
}

/** Largest body worth reading: the json limit plus every attachment as base64. */
export const MAX_BODY_BYTES =
  LIMITS.jsonBytes +
  LIMITS.attachmentsPerMessage * (Math.ceil(LIMITS.attachmentBytes / 3) * 4 + 64);

const LOOPBACK_ADDRESSES: ReadonlySet<string> = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/** True when the peer address of a connection is this machine. Unknown addresses are refused. */
export function isLoopbackAddress(address: string | undefined): boolean {
  return address !== undefined && LOOPBACK_ADDRESSES.has(address);
}

/**
 * Headers that tunnels and reverse proxies add and a client cannot strip. A request carrying
 * any of them has been relayed, so its loopback peer address says nothing about its origin.
 */
const FORWARDING_HEADERS = [
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'forwarded',
  'via',
  'x-real-ip',
  'cf-connecting-ip',
  'true-client-ip',
] as const;

/** True when the request was relayed by a tunnel or a proxy. */
export function isForwardedRequest(headers: IncomingMessage['headers']): boolean {
  return FORWARDING_HEADERS.some((name) => headers[name] !== undefined);
}

/** A Host header is a name and an optional port, nothing else: no userinfo, path or spaces. */
const HOST_HEADER_PATTERN = /^(\[::1\]|[a-z0-9.-]+)(?::(\d{1,5}))?$/i;

export interface LocalHost {
  /** Lower-case host name, "[::1]" for IPv6. */
  hostname: string;
  /** Digits only, or undefined when the header names no port. */
  port: string | undefined;
}

/**
 * Parses a Host header that names this machine; null for anything else (a foreign name, or a
 * value that is more than a name and a port, which may be DNS rebinding or a parser trick).
 */
export function parseLocalHost(value: string | undefined): LocalHost | null {
  if (!value) return null;
  const match = HOST_HEADER_PATTERN.exec(value);
  const hostname = match?.[1]?.toLowerCase();
  if (!match || !hostname || !LOCAL_HOSTNAME_PATTERN.test(hostname)) return null;
  const port = match[2];
  if (port !== undefined && Number(port) > 65_535) return null;
  return { hostname, port };
}

/** True when the Host header names this machine. */
export function isLocalHostHeader(value: string | undefined): boolean {
  return parseLocalHost(value) !== null;
}

/** Canonical form of an origin ("HTTP://Localhost:80/" gives "http://localhost"), or null. */
export function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** True when the Content-Type header names JSON, parameters and letter case aside. */
export function isJsonContentType(value: string | undefined): boolean {
  return value?.split(';', 1)[0]?.trim().toLowerCase() === 'application/json';
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', Buffer.byteLength(payload));
  res.end(payload);
}

/** Maps any thrown value to an ApiErrorBody response. Unknown errors become a generic 500. */
export function sendError(
  res: ServerResponse,
  error: unknown,
  onUnexpected?: (e: unknown) => void,
): void {
  const known = error instanceof UkazkaError;
  if (!known) onUnexpected?.(error);
  const code: ApiErrorCode = known ? error.code : 'internal';
  const body: ApiErrorBody = {
    error: { code, message: known ? error.message : 'Internal error' },
  };
  if (res.headersSent) {
    res.end();
    return;
  }
  const status = error instanceof RequestLimitError ? error.status : STATUS_BY_CODE[code];
  // After refusing a body we did not read, the connection cannot be reused.
  if (code === 'too_large' || status === 408 || status === 503)
    res.setHeader('Connection', 'close');
  sendJson(res, status, body);
}

/**
 * Reads the request body, refusing anything larger than `maxBytes` and anything that takes
 * longer than `timeoutMs` in total (a slow trickle does not extend it).
 */
export function readBody(
  req: IncomingMessage,
  maxBytes: number,
  timeoutMs: number = SERVER_LIMITS.bodyReadMs,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      req.pause();
      reject(new RequestLimitError(408, 'bad_request', 'The request body took too long to arrive'));
    }, timeoutMs);
    timer.unref();
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > maxBytes) {
      reject(new UkazkaError('too_large', 'Request body is too large'));
      return;
    }
    const chunks: Buffer[] = [];
    let total = 0;
    const onData = (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        cleanup();
        req.pause();
        reject(new UkazkaError('too_large', 'Request body is too large'));
        return;
      }
      chunks.push(chunk);
    };
    const onEnd = () => {
      cleanup();
      resolve(Buffer.concat(chunks));
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    function cleanup() {
      clearTimeout(timer);
      req.off('data', onData);
      req.off('end', onEnd);
      req.off('error', onError);
    }
    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
  });
}

/** Parses a JSON body; an empty or malformed body is a bad_request. */
export function parseJson(body: Buffer): unknown {
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    throw new NoteValidationError('Body is not valid JSON');
  }
}
