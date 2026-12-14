import {
  API_PREFIX,
  HOST_TAG,
  isSafeSourcePath,
  LOCAL_HOSTNAME_PATTERN,
  SOURCE_ATTR,
} from '../../shared';
import { readSource } from '../anchor';
import { createHttpTransport } from '../transport';
import { boot } from './boot.controller';
import { parseIdleOpacity } from './idle-opacity.util';
import { BOOT_FLAG } from './shell.constant';

type Flagged = Record<symbol, unknown>;

/** Origin of the script that loaded us plus the handler prefix; the page's own origin without a script. */
function handlerBase(script: HTMLScriptElement | null): string {
  try {
    if (script?.src) return new URL(script.src).origin + API_PREFIX;
  } catch {
    // An unparsable src means we cannot tell where the handler lives; use the page origin.
  }
  return location.origin + API_PREFIX;
}

/**
 * Entry of the embedded mode (a `<script>` served by the dev server). Runs only on local hosts, only
 * once per window, and only after the document is parsed.
 */
export function startEmbedded(script: HTMLScriptElement | null): void {
  if (!LOCAL_HOSTNAME_PATTERN.test(location.hostname)) return;
  const flagged = window as unknown as Flagged;
  if (flagged[BOOT_FLAG] || document.querySelector(HOST_TAG)) return;
  flagged[BOOT_FLAG] = true;

  // Astro's dev toolbar removes its annotations after parsing.
  const astroRoot = script?.dataset.astroRoot;
  if (astroRoot) {
    const prefix = `${astroRoot.replaceAll('\\', '/').replace(/\/$/, '')}/`;
    const capture = () => {
      for (const element of document.querySelectorAll(
        '[data-astro-source-file][data-astro-source-loc]',
      )) {
        if (element.hasAttribute(SOURCE_ATTR)) continue;
        const source = readSource(element);
        if (!source) continue;
        const path = source.file.replaceAll('\\', '/');
        const file = path.startsWith(prefix) ? path.slice(prefix.length) : path;
        if (isSafeSourcePath(file))
          element.setAttribute(SOURCE_ATTR, `${file}:${source.line}:${source.column}`);
      }
    };
    capture();
    document.addEventListener('astro:after-swap', capture);
  }
  const run = () => {
    boot({
      transport: createHttpTransport(handlerBase(script)),
      accent: script?.dataset.accent,
      hotkey: script?.dataset.hotkey,
      idleOpacity: parseIdleOpacity(script?.dataset.idleOpacity),
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
}
