import { hasControlChars } from './sanitize-text.util';

/**
 * True for a place in code the tool will accept and print: a path relative to the project root,
 * without ".." segments, a leading slash or drive letter, and without control characters.
 */
export function isSafeSourcePath(path: string): boolean {
  if (path.length === 0 || hasControlChars(path)) return false;
  if (path.startsWith('/') || path.startsWith('\\')) return false;
  if (/^[A-Za-z]:/.test(path)) return false;
  return !path.split(/[/\\]/).includes('..');
}
