import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The overlay bundle the build puts next to the running module. */
export function defaultOverlayFile(): string {
  return join(dirname(fileURLToPath(import.meta.url)), 'overlay.js');
}
