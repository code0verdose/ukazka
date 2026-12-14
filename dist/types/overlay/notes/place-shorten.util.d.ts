/** Longest place text shown in the chip before the start of the path is cut. */
export declare const PLACE_MAX_CHARS = 36;
/**
 * Shortens "dir/dir/file.tsx:8" from the start so that the file name and line always stay visible:
 * whole leading directories are replaced by an ellipsis until the text fits. Pure.
 */
export declare function shortenPlace(place: string, max?: number): string;
