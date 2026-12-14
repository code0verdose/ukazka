import type { JsxSourceOptions, JsxSourceResult } from './jsx-source.types';
/**
 * Adds SOURCE_ATTR="file:line:column" to host JSX elements.
 * Returns null when nothing changed or the file could not be parsed: the tool must never break a build.
 */
export declare function addJsxSource(code: string, options: JsxSourceOptions): JsxSourceResult | null;
