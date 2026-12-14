import type { UkazkaHandler, UkazkaHandlerOptions } from './handler.types';
/** Interval of the comment line that keeps idle event streams open. */
export declare const SSE_HEARTBEAT_MS = 25000;
/**
 * Connect-style handler for everything under API_PREFIX: notes API, event stream,
 * overlay bundle and attachment files.
 */
export declare function createUkazkaHandler(options: UkazkaHandlerOptions): UkazkaHandler;
