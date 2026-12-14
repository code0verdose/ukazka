import type { IncomingMessage, ServerResponse } from 'node:http';
export interface UkazkaHandlerOptions {
    /** Project root: holds the storage directory, source paths are relative to it. */
    root: string;
    /** Path to the overlay bundle. Defaults to "overlay.js" next to the running module. */
    overlayFile?: string;
    /**
     * Origins (scheme, host, port) besides the handler's own that may call it, e.g.
     * "http://localhost:5173" for pages served by another dev server. Default: none.
     */
    allowedOrigins?: string[];
    /**
     * Called once, the first time a request relayed by a tunnel or proxy is refused. Defaults to
     * a warning on stderr.
     */
    onForwardedRequest?: () => void;
}
/**
 * Connect-style request handler. Requests outside API_PREFIX are passed to `next`
 * (or answered with 404 when there is no `next`).
 */
export type UkazkaRequestHandler = (req: IncomingMessage, res: ServerResponse, next?: (error?: unknown) => void) => void;
export interface UkazkaHandler {
    handle: UkazkaRequestHandler;
    /** Stops file watching and closes open event streams. */
    close(): Promise<void>;
}
export interface StandaloneServerOptions extends UkazkaHandlerOptions {
    /** Defaults to DEFAULT_PORT. */
    port?: number;
}
export interface StandaloneServer {
    url: string;
    port: number;
    close(): Promise<void>;
}
