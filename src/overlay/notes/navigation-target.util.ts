import type { PageRef } from '../../shared';

function sameOrigin(candidate: string, origin: string): string | null {
  try {
    const url = new URL(candidate, origin);
    return url.origin === origin ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Where to go to see a note's page: the stored address when it is on this origin, otherwise the
 * stored path on this origin (the dev server may have changed port). Notes come from disk, so
 * anything that would leave the origin is refused.
 */
export function navigationTarget(page: PageRef, origin: string): string | null {
  // An absolute address is taken as is; a bare path is resolved against this origin.
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(page.url);
  const fromUrl = hasScheme ? sameOrigin(page.url, origin) : null;
  if (fromUrl) return fromUrl;
  const rooted = page.path.startsWith('/') && !page.path.startsWith('//');
  return rooted ? sameOrigin(page.path, origin) : null;
}
