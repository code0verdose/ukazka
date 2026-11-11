const MAX_PATH_LENGTH = 1024;
const MAX_SEGMENT_LENGTH = 255;

/**
 * Letters, combining marks and digits of any alphabet, plus `. _ @ ( ) + [ ] -`, and a space
 * between them. Route folders like `[id]`, `(group)` and `@slot` need the brackets and `@`.
 */
const SEGMENT_PATTERN = /^[\p{L}\p{M}\p{N}._@()+[\]-]+(?: [\p{L}\p{M}\p{N}._@()+[\]-]+)*$/u;
const DOTS_ONLY_PATTERN = /^\.+$/;

/**
 * True for a place in code the tool will accept and print: a relative path of `/`-separated
 * segments, each built only from allowed characters. Everything else is refused, so schemes
 * (`file:`), `~`, `$VAR`, percent-encoding, backslashes, drive letters, look-alike dots and
 * invisible characters never get through. Segments made of dots only (`.`, `..`, `...`), empty
 * segments, and spaces at the edge of a segment or of the path are refused too.
 */
export function isSafeSourcePath(path: string): boolean {
  if (path.length === 0 || path.length > MAX_PATH_LENGTH) return false;
  return path
    .split('/')
    .every(
      (segment) =>
        segment.length <= MAX_SEGMENT_LENGTH &&
        SEGMENT_PATTERN.test(segment) &&
        !DOTS_ONLY_PATTERN.test(segment),
    );
}
