/** Longest place text shown in the chip before the start of the path is cut. */
export const PLACE_MAX_CHARS = 36;

/**
 * Shortens "dir/dir/file.tsx:8" from the start so that the file name and line always stay visible:
 * whole leading directories are replaced by an ellipsis until the text fits. Pure.
 */
export function shortenPlace(place: string, max: number = PLACE_MAX_CHARS): string {
  if (place.length <= max) return place;
  const parts = place.split('/');
  const file = parts.pop() as string;
  let kept = file;
  if (parts.length === 0) return place;
  for (let i = parts.length - 1; i >= 0; i--) {
    const next = `${parts[i]}/${kept}`;
    if (`…/${next}`.length > max) break;
    kept = next;
  }
  return `…/${kept}`;
}
