/**
 * Control characters (C0, DEL, C1), bidirectional controls and Unicode line/paragraph
 * separators: they move the terminal cursor, restyle output, reorder text or split lines.
 */
const UNSAFE_CLASS = '\\p{Cc}\\u061c\\u200e\\u200f\\u2028\\u2029\\u202a-\\u202e\\u2066-\\u2069';
const UNSAFE = new RegExp(`[${UNSAFE_CLASS}]`, 'gu');
const UNSAFE_EXCEPT_LINE_FEED = new RegExp(`(?!\\n)[${UNSAFE_CLASS}]`, 'gu');
const UNSAFE_PROBE = new RegExp(`[${UNSAFE_CLASS}]`, 'u');

export interface SanitizeOptions {
  /** Keep "\n" (message text). Everything else unsafe is removed either way. */
  multiline?: boolean;
}

/** Removes everything that can forge or restyle terminal output. Pure. */
export function sanitizeText(value: string, options: SanitizeOptions = {}): string {
  return value.replace(options.multiline ? UNSAFE_EXCEPT_LINE_FEED : UNSAFE, '');
}

/** True when a single-line value holds anything `sanitizeText` would remove. */
export function hasControlChars(value: string): boolean {
  return UNSAFE_PROBE.test(value);
}
