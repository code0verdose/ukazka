import { relative, sep } from 'node:path';
import type { HtmlTagDescriptor, Plugin } from 'vite';
import { createUkazkaHandler } from '../core/http.middleware';
import { findProjectRoot } from '../core/project-root.util';
import { API_PREFIX } from '../shared';
import { addJsxSource } from '../transform';

export interface UkazkaViteOptions {
  /** Project root. Defaults to the nearest directory with `.git` above the Vite root. */
  root?: string;
  /** Accent color of the overlay, any CSS color. */
  accent?: string;
  /** Hotkey that toggles the overlay, e.g. "Alt+U". */
  hotkey?: string;
}

const LOCAL_LISTEN_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '::1']);

/** True when Vite is told to listen on more than this machine (`--host`, `server.host`). */
function listensBeyondLoopback(host: string | boolean | undefined): boolean {
  if (host === undefined || host === false) return false;
  return host === true || !LOCAL_LISTEN_HOSTS.has(host);
}

const JSX_FILE_PATTERN = /\.(jsx|tsx)$/;
const NODE_MODULES_PATTERN = /[\\/]node_modules[\\/]/;

/** Module id without the query string Vite appends (`?t=…`, `?v=…`). */
function stripQuery(id: string): string {
  const index = id.indexOf('?');
  return index === -1 ? id : id.slice(0, index);
}

/**
 * Vite plugin, active on the dev server only: marks JSX elements with their source location,
 * mounts the request handler and injects the overlay script.
 * Uses only hooks that exist in Vite 5 to 8; the module filter lives in the handler body.
 */
export function ukazka(options: UkazkaViteOptions = {}): Plugin {
  let root = options.root;

  return {
    name: 'ukazka',
    apply: 'serve',
    enforce: 'pre',

    configResolved(config) {
      root = options.root ?? findProjectRoot(config.root);
    },

    configureServer(server) {
      const handler = createUkazkaHandler({ root: root ?? findProjectRoot(process.cwd()) });
      server.middlewares.use(handler.handle);

      if (listensBeyondLoopback(server.config.server.host)) {
        server.config.logger.warn(
          'ukazka only answers requests from this machine; other devices on the network get 403',
        );
      }

      const close = server.close.bind(server);
      server.close = async () => {
        await handler.close();
        await close();
      };
    },

    transform(code, id) {
      if (id.startsWith('\0')) return null;
      const file = stripQuery(id);
      if (!JSX_FILE_PATTERN.test(file) || NODE_MODULES_PATTERN.test(file)) return null;

      const projectRoot = root ?? findProjectRoot(process.cwd());
      const result = addJsxSource(code, {
        file: relative(projectRoot, file).split(sep).join('/'),
      });
      return result ? { code: result.code, map: result.map } : null;
    },

    transformIndexHtml() {
      const attrs: Record<string, string | boolean> = {
        src: `${API_PREFIX}/overlay.js`,
        defer: true,
      };
      if (options.accent) attrs['data-accent'] = options.accent;
      if (options.hotkey) attrs['data-hotkey'] = options.hotkey;
      const script: HtmlTagDescriptor = { tag: 'script', attrs, injectTo: 'body' };
      return [script];
    },
  };
}
