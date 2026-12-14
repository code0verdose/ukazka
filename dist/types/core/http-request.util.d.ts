import type { IncomingMessage, ServerResponse } from 'node:http';
import { type ApiErrorCode, UkazkaError } from '../shared';
export declare const STATUS_BY_CODE: Readonly<Record<ApiErrorCode, number>>;
/** A refusal with its own HTTP status, for limits that have no code of their own in the API. */
export declare class RequestLimitError extends UkazkaError {
    readonly status: number;
    constructor(status: number, code: ApiErrorCode, message: string);
}
/** Largest body worth reading: the json limit plus every attachment as base64. */
export declare const MAX_BODY_BYTES: number;
/** True when the peer address of a connection is this machine. Unknown addresses are refused. */
export declare function isLoopbackAddress(address: string | undefined): boolean;
/** True when the request was relayed by a tunnel or a proxy. */
export declare function isForwardedRequest(headers: IncomingMessage['headers']): boolean;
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
export declare function parseLocalHost(value: string | undefined): LocalHost | null;
/** True when the Host header names this machine. */
export declare function isLocalHostHeader(value: string | undefined): boolean;
/** Canonical form of an origin ("HTTP://Localhost:80/" gives "http://localhost"), or null. */
export declare function normalizeOrigin(value: string): string | null;
/** True when the Content-Type header names JSON, parameters and letter case aside. */
export declare function isJsonContentType(value: string | undefined): boolean;
export declare function sendJson(res: ServerResponse, status: number, body: unknown): void;
/** Maps any thrown value to an ApiErrorBody response. Unknown errors become a generic 500. */
export declare function sendError(res: ServerResponse, error: unknown, onUnexpected?: (e: unknown) => void): void;
/**
 * Reads the request body, refusing anything larger than `maxBytes` and anything that takes
 * longer than `timeoutMs` in total (a slow trickle does not extend it).
 */
export declare function readBody(req: IncomingMessage, maxBytes: number, timeoutMs?: number): Promise<Buffer>;
/** Parses a JSON body; an empty or malformed body is a bad_request. */
export declare function parseJson(body: Buffer): unknown;
