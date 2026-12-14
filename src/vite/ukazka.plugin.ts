import { existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { HtmlTagDescriptor, Plugin } from 'vite';
import { createUkazkaHandler } from '../core/http.middleware';
import { defaultOverlayFile } from '../core/overlay-file.util';
import { findProjectRoot } from '../core/project-root.util';
import { API_PREFIX, STORAGE_DIR } from '../shared';
import { addJsxSource } from '../transform';
import { addTemplateSource } from '../transform/template-source.transform';

export interface UkazkaViteOptions {
  /** Only mark sources. Use with standalone HTTP in SSR frameworks. */
  sourceOnly?: boolean;
  /** Project root. Defaults to the nearest directory with `.git` above the Vite root. */
  root?: string;
  /** Accent color of the overlay, any CSS color. */
  accent?: string;
  /** Hotkey that toggles the overlay, e.g. "Alt+U". */
  hotkey?: string;
  /**
   * Opacity of the dock, breadcrumbs and panels while nothing hovers or focuses them,
   * from 0.2 to 1. Defaults to 0.5; 1 keeps them solid.
   */
  idleOpacity?: number;
  /**
   * Origins besides the dev server's own that may write notes, e.g. "https://app.localhost:8443"
   * when a local HTTPS proxy sits in front of Vite. Default: none.
   */
  allowedOrigins?: string[];
  /** Path to the overlay bundle. Defaults to "overlay.js" next to the plugin. */
  overlayFile?: string;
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
  let announced = false;

  const plugin: Plugin = {
    name: 'ukazka',
    apply: 'serve',
    enforce: 'pre',

    configResolved(config) {
      root = options.root ?? findProjectRoot(config.root);
    },

    configureServer(server) {
      const projectRoot = root ?? findProjectRoot(process.cwd());
      const overlayFile = options.overlayFile ?? defaultOverlayFile();
      const handler = createUkazkaHandler({
        root: projectRoot,
        overlayFile,
        allowedOrigins: options.allowedOrigins,
        onForwardedRequest: () =>
          server.config.logger.warn(
            'ukazka refused a request relayed by a tunnel or proxy: it does not work through a tunnel or proxy, open the dev server directly on this machine',
          ),
      });
      server.middlewares.use(handler.handle);

      if (!announced) {
        announced = true;
        const { logger } = server.config;
        if (!existsSync(overlayFile)) {
          logger.warn(
            `ukazka: the overlay bundle is missing at ${overlayFile}; run "pnpm build" in the package`,
          );
        }
        logger.info(`ukazka: notes are kept in ${join(projectRoot, STORAGE_DIR)}`);
      }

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
      if (NODE_MODULES_PATTERN.test(file)) return null;
      if (/\.(vue|svelte)$/.test(file)) {
        if (file !== id || (!file.startsWith('/') && !/^[A-Za-z]:[\\/]/.test(file))) return null;
        return addTemplateSource(
          code,
          file,
          relative(root ?? findProjectRoot(process.cwd()), file)
            .split(sep)
            .join('/'),
        );
      }
      if (!JSX_FILE_PATTERN.test(file)) return null;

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
      if (options.idleOpacity !== undefined) {
        attrs['data-idle-opacity'] = String(options.idleOpacity);
      }
      const script: HtmlTagDescriptor = { tag: 'script', attrs, injectTo: 'body' };
      return [script];
    },
  };
  if (options.sourceOnly) {
    delete plugin.configureServer;
    delete plugin.transformIndexHtml;
  }
  return plugin;
}
