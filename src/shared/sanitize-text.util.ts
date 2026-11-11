/**
 * Control characters (C0, DEL, C1), the whole format category (zero-width characters, bidirectional
 * controls, tag characters U+E0000-E007F, soft hyphen and the like), variation selectors
 * (U+FE00-FE0F, U+E0100-E01EF) and Unicode line/paragraph separators. They move the terminal
 * cursor, restyle output, reorder or split text, or hide instructions from a human reader that a
 * model still reads.
 */
const UNSAFE_CLASS =
  '\\p{Cc}\\p{Cf}\\u2028\\u2029\\ufe00-\\ufe0f\\u{e0000}-\\u{e007f}\\u{e0100}-\\u{e01ef}';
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
