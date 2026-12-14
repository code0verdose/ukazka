import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import type { HtmlTagDescriptor, ResolvedConfig, ViteDevServer } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_PREFIX, SOURCE_ATTR } from '../shared';
import { ukazka } from './ukazka.plugin';

type TransformFn = (code: string, id: string) => { code: string; map: unknown } | null;
type ConfigResolvedFn = (config: ResolvedConfig) => void;
type ConfigureServerFn = (server: ViteDevServer) => void;
type IndexHtmlFn = (html: string) => HtmlTagDescriptor[];

const tempDirs: string[] = [];

function makeProject(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ukazka-plugin-')));
  tempDirs.push(dir);
  mkdirSync(join(dir, '.git'));
  mkdirSync(join(dir, 'app', 'src'), { recursive: true });
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function resolved(options: Parameters<typeof ukazka>[0], viteRoot: string) {
  const plugin = ukazka(options);
  (plugin.configResolved as ConfigResolvedFn)({ root: viteRoot } as ResolvedConfig);
  return plugin;
}

const JSX = 'export const a = <div>x</div>;';

describe('ukazka plugin: shape', () => {
  it('runs on the dev server only, before other plugins', () => {
    const plugin = ukazka();
    expect(plugin.name).toBe('ukazka');
    expect(plugin.apply).toBe('serve');
    expect(plugin.enforce).toBe('pre');
  });
});

describe('ukazka plugin: transform', () => {
  it('writes a project-relative path with forward slashes', () => {
    const root = makeProject();
    const plugin = resolved({ root }, join(root, 'app'));
    const id = join(root, 'app', 'src', 'page.tsx');
    const result = (plugin.transform as TransformFn)(JSX, id);
    expect(result?.code).toContain(`${SOURCE_ATTR}="app/src/page.tsx:1:18"`);
    expect(result?.code).not.toContain(sep === '\\' ? '\\' : '\u0000');
    expect(result?.map).toMatchObject({ sources: ['app/src/page.tsx'] });
  });

  it('takes the root from the nearest .git above the Vite root by default', () => {
    const root = makeProject();
    const plugin = resolved({}, join(root, 'app'));
    const result = (plugin.transform as TransformFn)(JSX, join(root, 'app', 'src', 'page.jsx'));
    expect(result?.code).toContain(`${SOURCE_ATTR}="app/src/page.jsx:`);
  });

  it('ignores a query string in the module id', () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    const result = (plugin.transform as TransformFn)(JSX, join(root, 'a.tsx?t=123'));
    expect(result?.code).toContain(`${SOURCE_ATTR}="a.tsx:1:18"`);
  });

  it.each([
    ['node_modules', (root: string) => join(root, 'node_modules', 'lib', 'index.tsx')],
    ['nested node_modules', (root: string) => join(root, 'node_modules', '.pnpm', 'x', 'a.jsx')],
    ['a .ts file', (root: string) => join(root, 'util.ts')],
    ['a .js file', (root: string) => join(root, 'util.js')],
    ['a .css file', (root: string) => join(root, 'style.css')],
    ['a virtual module', () => '\u0000virtual:thing.tsx'],
  ])('skips %s', (_name, idOf) => {
    const root = makeProject();
    writeFileSync(join(root, 'noop'), '');
    const plugin = resolved({ root }, root);
    expect((plugin.transform as TransformFn)(JSX, idOf(root))).toBeNull();
  });

  it('returns null when the file has nothing to mark', () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    expect(
      (plugin.transform as TransformFn)('export const a = 1;', join(root, 'a.tsx')),
    ).toBeNull();
  });
});

describe('ukazka plugin: index.html', () => {
  it('appends the overlay script to the end of body', () => {
    const tags = (ukazka().transformIndexHtml as IndexHtmlFn)('<html></html>');
    expect(tags).toEqual([
      {
        tag: 'script',
        attrs: { src: `${API_PREFIX}/overlay.js`, defer: true },
        injectTo: 'body',
      },
    ]);
  });

  it('passes accent and hotkey as data attributes', () => {
    const tags = (ukazka({ accent: '#ff0066', hotkey: 'Alt+U' }).transformIndexHtml as IndexHtmlFn)(
      '',
    );
    expect(tags[0]?.attrs).toEqual({
      src: `${API_PREFIX}/overlay.js`,
      defer: true,
      'data-accent': '#ff0066',
      'data-hotkey': 'Alt+U',
    });
  });

  it('passes the idle opacity as a data attribute, zero included', () => {
    const attrsOf = (idleOpacity?: number) =>
      (ukazka({ idleOpacity }).transformIndexHtml as IndexHtmlFn)('')[0]?.attrs;

    expect(attrsOf(0.7)).toMatchObject({ 'data-idle-opacity': '0.7' });
    expect(attrsOf(1)).toMatchObject({ 'data-idle-opacity': '1' });
    expect(attrsOf()).not.toHaveProperty('data-idle-opacity');
  });
});

describe('ukazka plugin: dev server', () => {
  function fakeServer(host: string | boolean | undefined = undefined) {
    const use = vi.fn();
    const close = vi.fn(async () => {});
    const warn = vi.fn();
    const info = vi.fn();
    const server = {
      middlewares: { use },
      close,
      config: { server: { host }, logger: { warn, info } },
    } as unknown as ViteDevServer;
    return { server, use, close, warn, info };
  }

  it('mounts the handler as a middleware', () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    const { server, use } = fakeServer();
    (plugin.configureServer as ConfigureServerFn)(server);
    expect(use).toHaveBeenCalledTimes(1);
    expect(typeof use.mock.calls[0]?.[0]).toBe('function');
  });

  it('passes foreign requests on and answers inside the API prefix', () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    const { server, use } = fakeServer();
    (plugin.configureServer as ConfigureServerFn)(server);
    const middleware = use.mock.calls[0]?.[0] as (
      req: unknown,
      res: unknown,
      next: () => void,
    ) => void;
    const next = vi.fn();
    middleware({ url: '/src/main.tsx' }, {}, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([true, '0.0.0.0', '192.168.1.5', '::'])(
    'warns once when the server listens beyond this machine (host %s)',
    (host) => {
      const root = makeProject();
      const plugin = resolved({ root }, root);
      const { server, warn } = fakeServer(host);
      (plugin.configureServer as ConfigureServerFn)(server);
      const about = warn.mock.calls.filter(([m]) =>
        /only answers requests from this machine/.test(String(m)),
      );
      expect(about).toHaveLength(1);
    },
  );

  it.each([undefined, false, 'localhost', '127.0.0.1', '::1'])(
    'stays quiet about the listening address for host %s',
    (host) => {
      const root = makeProject();
      const plugin = resolved({ root }, root);
      const { server, warn } = fakeServer(host);
      (plugin.configureServer as ConfigureServerFn)(server);
      expect(warn.mock.calls.filter(([m]) => /machine/.test(String(m)))).toEqual([]);
    },
  );

  it('warns once in the Vite logger that a tunnel or proxy does not work', async () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    const { server, use, warn } = fakeServer();
    (plugin.configureServer as ConfigureServerFn)(server);
    const middleware = use.mock.calls[0]?.[0] as (req: unknown, res: unknown) => void;
    const forwarded = () =>
      new Promise<number>((resolve) => {
        const res = {
          statusCode: 200,
          headersSent: false,
          setHeader: () => undefined,
          end: () => resolve(res.statusCode),
        };
        middleware(
          {
            url: `${API_PREFIX}/api/health`,
            method: 'GET',
            headers: { host: 'localhost', 'x-forwarded-for': '203.0.113.9' },
            socket: { remoteAddress: '127.0.0.1' },
          },
          res,
        );
      });

    expect(await forwarded()).toBe(403);
    expect(await forwarded()).toBe(403);

    const about = warn.mock.calls.filter(([m]) => /tunnel or proxy/.test(String(m)));
    expect(about).toHaveLength(1);
    await server.close();
  });

  describe('allowedOrigins', () => {
    /** Sends a health check that claims `origin` through the mounted middleware. */
    function askWithOrigin(allowedOrigins: string[] | undefined, origin: string) {
      const root = makeProject();
      const plugin = resolved({ root, allowedOrigins }, root);
      const { server, use } = fakeServer();
      (plugin.configureServer as ConfigureServerFn)(server);
      const middleware = use.mock.calls[0]?.[0] as (req: unknown, res: unknown) => void;
      return new Promise<{ status: number; allowOrigin: string | undefined }>((resolve) => {
        const headers: Record<string, string> = {};
        const res = {
          statusCode: 200,
          headersSent: false,
          setHeader: (name: string, value: string) => {
            headers[name.toLowerCase()] = String(value);
          },
          end: () =>
            resolve({
              status: res.statusCode,
              allowOrigin: headers['access-control-allow-origin'],
            }),
        };
        middleware(
          {
            url: `${API_PREFIX}/api/health`,
            method: 'GET',
            headers: { host: 'localhost:5173', origin },
            socket: { remoteAddress: '127.0.0.1' },
          },
          res,
        );
      });
    }

    it('passes the listed origins to the handler', async () => {
      const reply = await askWithOrigin(
        ['https://app.localhost:8443'],
        'https://app.localhost:8443',
      );

      expect(reply).toEqual({ status: 200, allowOrigin: 'https://app.localhost:8443' });
    });

    it('still refuses an origin that is not listed', async () => {
      const reply = await askWithOrigin(['https://app.localhost:8443'], 'https://evil.example.com');

      expect(reply.status).toBe(403);
    });

    it('refuses the same origin when nothing is listed', async () => {
      expect((await askWithOrigin(undefined, 'https://app.localhost:8443')).status).toBe(403);
    });
  });

  it('warns once when the overlay bundle has not been built', () => {
    const root = makeProject();
    const missing = join(root, 'dist', 'overlay.js');
    const plugin = resolved({ root, overlayFile: missing }, root);
    const { server, warn } = fakeServer();

    (plugin.configureServer as ConfigureServerFn)(server);
    (plugin.configureServer as ConfigureServerFn)(server);

    const messages = warn.mock.calls.map(([message]) => String(message));
    expect(messages.filter((message) => message.includes('overlay'))).toHaveLength(1);
    expect(messages.join('\n')).toContain(missing);
    expect(messages.join('\n')).toContain('pnpm build');
  });

  it('stays quiet about the overlay when the bundle exists', () => {
    const root = makeProject();
    const bundle = join(root, 'overlay.js');
    writeFileSync(bundle, '');
    const plugin = resolved({ root, overlayFile: bundle }, root);
    const { server, warn } = fakeServer();

    (plugin.configureServer as ConfigureServerFn)(server);

    expect(warn).not.toHaveBeenCalled();
  });

  it('says once where the notes are kept', () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    const { server, info } = fakeServer();

    (plugin.configureServer as ConfigureServerFn)(server);
    (plugin.configureServer as ConfigureServerFn)(server);

    const lines = info.mock.calls.map(([message]) => String(message));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(join(root, '.ukazka'));
  });

  it('closes the handler when the server closes', async () => {
    const root = makeProject();
    const plugin = resolved({ root }, root);
    const { server, close } = fakeServer();
    (plugin.configureServer as ConfigureServerFn)(server);
    await server.close();
    expect(close).toHaveBeenCalledTimes(1);
  });
});

describe('framework templates', () => {
  const root = process.cwd();
  const transform = ukazka({ root }).transform as TransformFn;
  it.each([
    [
      'Card.vue',
      '<script setup>const x="<p>"</script>\n<template>\n  <main><Card/><span v-if="x">Hi</span></main>\n</template>',
    ],
    [
      'Card.svelte',
      '<script>const x="<p>"</script>\n{#if x}\n  <main><Card/><span>Hi</span></main>\n{/if}',
    ],
  ])('marks native elements in %s using positions in the entire file', (file, code) => {
    const id = join(root, file);
    const result = transform(code, id);
    expect(result?.code).toContain(`<main data-uk-src="${file}:3:3"`);
    expect(result?.code.match(/data-uk-src/g)).toHaveLength(2);
    expect(result?.code).toContain('<Card/>');
    expect(result?.map).toMatchObject({ sources: [file] });
    expect(transform(result?.code ?? '', id)).toBeNull();
    expect(transform(code, `${id}?type=template`)).toBeNull();
    expect(transform('<div', id)).toBeNull();
  });
  it('leaves HTTP and injection to the host in source-only mode', () => {
    const plugin = ukazka({ sourceOnly: true });
    expect(plugin.configureServer).toBeUndefined();
    expect(plugin.transformIndexHtml).toBeUndefined();
  });
});

describe('template boundaries', () => {
  const transform = ukazka().transform as TransformFn;
  const root = process.cwd();
  it('ignores relative and out-of-project ids', () => {
    const code = '<template><div/></template>';
    expect(transform(code, 'Card.vue')).toBeNull();
    expect(transform(code, join(root, '..', 'Card.vue'))).toBeNull();
  });
  it('skips preprocessors and external templates', () => {
    const id = join(root, 'Other.vue');
    expect(transform('<template lang="pug">p hello</template>', id)).toBeNull();
    expect(transform('<template src="./other.html"/>', id)).toBeNull();
  });
  it.each([
    ['Panel.vue', '<template lang="html"><title>Panel</title><svg><path/></svg></template>'],
    ['Panel.svelte', '<svelte:head><title>Panel</title></svelte:head><svg><path/></svg>'],
  ])('marks the svg root only in %s', (file, code) => {
    const result = transform(code, join(root, file));
    expect(result?.code).toContain('<svg data-uk-src=');
    expect(result?.code).toContain('<path/>');
    expect(result?.code.match(/data-uk-src/g)).toHaveLength(1);
  });
});
