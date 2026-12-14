/**
 * True for a place in code the tool will accept and print: a relative path of `/`-separated
 * segments, each built only from allowed characters. Everything else is refused, so schemes
 * (`file:`), `~`, `$VAR`, percent-encoding, backslashes, drive letters, look-alike dots and
 * invisible characters never get through. Segments made of dots only (`.`, `..`, `...`), empty
 * segments, and spaces at the edge of a segment or of the path are refused too.
 */
export declare function isSafeSourcePath(path: string): boolean;
