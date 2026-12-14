import type { StandaloneServer, StandaloneServerOptions } from './handler.types';
/** Starts the handler as a server of its own. Listens on 127.0.0.1 only. */
export declare function startStandaloneServer(options: StandaloneServerOptions): Promise<StandaloneServer>;
