import type { PageRef } from '../../shared';
/**
 * Where to go to see a note's page: the stored address when it is on this origin, otherwise the
 * stored path on this origin (the dev server may have changed port). Notes come from disk, so
 * anything that would leave the origin is refused.
 */
export declare function navigationTarget(page: PageRef, origin: string): string | null;
