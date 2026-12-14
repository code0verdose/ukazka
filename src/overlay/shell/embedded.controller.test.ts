// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createHttpTransport = vi.fn((_base: string) => ({
  kind: 'http' as const,
  capabilities: { live: false, attachments: false, screenshot: false },
  list: async () => [],
  create: vi.fn(),
  act: vi.fn(),
  subscribe: () => () => {},
  attachmentUrl: (file: string) => file,
}));

vi.mock('../transport', () => ({ createHttpTransport }));

const { startEmbedded } = await import('./embedded.controller');
const { BOOT_FLAG } = await import('./shell.constant');

type Win = Record<symbol, unknown>;
const hosts = () => document.querySelectorAll('ukazka-root');

function setUrl(url: string): void {
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(url);
}

function scriptTag(attrs: Record<string, string> = {}): HTMLScriptElement {
  const script = document.createElement('script');
  for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  return script;
}

beforeEach(() => {
  createHttpTransport.mockClear();
  setUrl('http://localhost:3000/');
  (window as unknown as Win)[BOOT_FLAG] = undefined;
  document.querySelector('ukazka-root')?.remove();
});

afterEach(() => {
  for (const host of hosts()) host.remove();
  vi.restoreAllMocks();
  Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true });
});

describe('startEmbedded', () => {
  it('mounts the overlay on a local host', () => {
    startEmbedded(null);
    expect(hosts()).toHaveLength(1);
  });

  it.each([
    'http://example.com/',
    'https://my-site.test.example.org/',
    'http://192.168.1.5:3000/',
    'http://localhost.evil.com/',
  ])('does nothing on %s', (url) => {
    setUrl(url);
    startEmbedded(null);
    expect(hosts()).toHaveLength(0);
    expect(createHttpTransport).not.toHaveBeenCalled();
  });

  it.each(['http://127.0.0.1:5173/', 'http://app.localhost:3000/'])('runs on %s', (url) => {
    setUrl(url);
    startEmbedded(null);
    expect(hosts()).toHaveLength(1);
  });

  it('does not start twice', () => {
    startEmbedded(null);
    startEmbedded(null);
    expect(hosts()).toHaveLength(1);
    expect(createHttpTransport).toHaveBeenCalledTimes(1);
  });

  it('does not start when a host element already exists', () => {
    document.documentElement.append(document.createElement('ukazka-root'));
    startEmbedded(null);
    expect(createHttpTransport).not.toHaveBeenCalled();
  });

  it('takes the handler address from the script it was loaded by', () => {
    startEmbedded(scriptTag({ src: 'http://localhost:4747/__ukazka/overlay.js' }));
    expect(createHttpTransport).toHaveBeenCalledWith('http://localhost:4747/__ukazka');
  });

  it('uses the page origin when the script has no usable address', () => {
    startEmbedded(scriptTag());
    expect(createHttpTransport).toHaveBeenCalledWith('http://localhost:3000/__ukazka');
  });

  it('reads accent and hotkey from the script tag data attributes', () => {
    startEmbedded(scriptTag({ 'data-accent': '#ff0066', 'data-hotkey': 'Ctrl+Shift+K' }));
    expect(hosts()[0]?.getAttribute('style')).toContain('#ff0066');
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        code: 'KeyK',
        ctrlKey: true,
        shiftKey: true,
        cancelable: true,
      }),
    );
    expect(hosts()[0]?.shadowRoot?.querySelector('.dock')?.getAttribute('data-open')).toBe('true');
  });

  it.each([
    ['0.8', '0.8'],
    ['1', '1'],
    ['0.2', '0.2'],
    ['junk', '0.5'],
    ['0.1', '0.5'],
    ['2', '0.5'],
  ])('reads data-idle-opacity %s as %s', (raw, expected) => {
    startEmbedded(scriptTag({ 'data-idle-opacity': raw }));
    expect(hosts()[0]?.getAttribute('style')).toContain(`--uk-idle-opacity: ${expected}`);
  });

  it('uses 0.5 without the attribute', () => {
    startEmbedded(scriptTag());
    expect(hosts()[0]?.getAttribute('style')).toContain('--uk-idle-opacity: 0.5');
  });

  it('waits for DOMContentLoaded while the document is still loading', () => {
    Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true });
    startEmbedded(null);
    expect(hosts()).toHaveLength(0);
    document.dispatchEvent(new Event('DOMContentLoaded'));
    expect(hosts()).toHaveLength(1);
  });
});

describe('main entry', () => {
  it('starts the overlay when the bundle is evaluated on a local page', async () => {
    vi.resetModules();
    (window as unknown as Win)[BOOT_FLAG] = undefined;
    await import('../main');
    expect(hosts()).toHaveLength(1);
  });

  it('stays silent on a non-local page', async () => {
    vi.resetModules();
    setUrl('https://example.com/');
    (window as unknown as Win)[BOOT_FLAG] = undefined;
    await import('../main');
    expect(hosts()).toHaveLength(0);
  });
});

it('captures Astro positions before the dev toolbar removes them', () => {
  const el = document.createElement('main');
  el.setAttribute('data-astro-source-file', '/repo/src/index.astro');
  el.setAttribute('data-astro-source-loc', '4:8');
  document.body.append(el);
  startEmbedded(scriptTag({ 'data-astro-root': '/repo' }));
  expect(el.getAttribute('data-uk-src')).toBe('src/index.astro:4:8');
  el.remove();
});

it('handles Astro navigation without overwriting markers or accepting outside paths', () => {
  startEmbedded(scriptTag({ 'data-astro-root': '/repo/' }));
  const group = document.createElement('div');
  document.body.append(group);
  const elements = [
    'src/new.astro',
    '/other/src/external.astro',
    '/repo/invalid.astro',
    '/repo/existing.astro',
  ].map((file) => {
    const el = document.createElement('p');
    el.dataset.astroSourceFile = file;
    el.dataset.astroSourceLoc = '1:2';
    group.append(el);
    return el;
  });
  elements[2]?.setAttribute('data-astro-source-loc', 'invalid');
  elements[3]?.setAttribute('data-uk-src', 'src/original.tsx:3:2');
  document.dispatchEvent(new Event('astro:after-swap'));
  expect(elements.map((el) => el.dataset.ukSrc)).toEqual([
    'src/new.astro:1:2',
    undefined,
    undefined,
    'src/original.tsx:3:2',
  ]);
  group.remove();
});
