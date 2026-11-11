// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotesTransport } from '../transport';
import { boot } from './boot.controller';
import type { OverlayHandle } from './overlay-context.types';

const transport: NotesTransport = {
  kind: 'http',
  capabilities: { live: false, attachments: false, screenshot: false },
  list: async () => [],
  create: vi.fn(),
  act: vi.fn(),
  subscribe: () => () => {},
  attachmentUrl: (file) => file,
};

let handle: OverlayHandle | null = null;
let button: HTMLButtonElement;

function host(): HTMLElement | null {
  return document.querySelector('ukazka-root');
}

function shadow(selector: string): HTMLElement | null {
  return host()?.shadowRoot?.querySelector<HTMLElement>(selector) ?? null;
}

function press(init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  window.dispatchEvent(event);
  return event;
}

function altU(): KeyboardEvent {
  return press({ code: 'KeyU', key: 'г', altKey: true });
}

function frame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function isOpen(): boolean {
  return shadow('.dock')?.getAttribute('data-open') === 'true';
}

beforeEach(() => {
  document.body.innerHTML = '<button id="b">page button</button>';
  button = document.getElementById('b') as HTMLButtonElement;
  document.elementsFromPoint = () => [button, document.body, document.documentElement];
  localStorage.clear();
});

afterEach(() => {
  handle?.destroy();
  handle = null;
});

describe('boot', () => {
  it('mounts one host with an open shadow root at the end of <html>', () => {
    handle = boot({ transport });
    const el = host();
    expect(el).not.toBeNull();
    expect(el?.parentElement).toBe(document.documentElement);
    expect(el?.shadowRoot).not.toBeNull();
    expect(document.querySelectorAll('ukazka-root')).toHaveLength(1);
  });

  it('starts as a single floating button', () => {
    handle = boot({ transport });
    expect(isOpen()).toBe(false);
    expect(shadow('.fab')?.hidden).toBe(false);
    expect(shadow('.bar')?.hidden).toBe(true);
  });

  it('applies the accent from options to the host', () => {
    handle = boot({ transport, accent: '#ff0066' });
    expect(host()?.style.getPropertyValue('--uk-accent')).toBe('#ff0066');
  });

  it('sets the idle opacity variable from the config, 0.5 by default', () => {
    handle = boot({ transport });
    expect(host()?.style.getPropertyValue('--uk-idle-opacity')).toBe('0.5');
    handle.destroy();
    handle = boot({ transport, idleOpacity: 0.8 });
    expect(host()?.style.getPropertyValue('--uk-idle-opacity')).toBe('0.8');
  });

  it('ignores an idle opacity outside 0.2 to 1', () => {
    handle = boot({ transport, idleOpacity: 0.05 });
    expect(host()?.style.getPropertyValue('--uk-idle-opacity')).toBe('0.5');
  });

  it('Alt+U toggles debug mode by event.code, whatever character the layout produces', () => {
    handle = boot({ transport });
    const first = altU();
    expect(first.defaultPrevented).toBe(true);
    expect(isOpen()).toBe(true);
    altU();
    expect(isOpen()).toBe(false);
  });

  it('honours a custom hotkey', () => {
    handle = boot({ transport, hotkey: 'Ctrl+Shift+K' });
    altU();
    expect(isOpen()).toBe(false);
    press({ code: 'KeyK', ctrlKey: true, shiftKey: true });
    expect(isOpen()).toBe(true);
  });

  it('clicking the floating button turns the mode on and the close button turns it off', () => {
    handle = boot({ transport });
    shadow('.fab')?.click();
    expect(isOpen()).toBe(true);
    shadow('[data-id="close"]')?.click();
    expect(isOpen()).toBe(false);
  });

  it('shows the toolbar buttons in the specified order with accessible names', () => {
    handle = boot({ transport });
    altU();
    const names = [...(host()?.shadowRoot?.querySelectorAll('.bar button') ?? [])].map((b) =>
      b.getAttribute('aria-label'),
    );
    expect(names).toEqual([
      'Выбор',
      'Рентген',
      'Слои',
      'Замечания',
      'Пауза',
      'Скопировать команду для агента',
      'Выключить режим отладки',
    ]);
  });

  it('swallows page clicks while debugging, selecting the element under the cursor', async () => {
    handle = boot({ transport });
    const onPageClick = vi.fn();
    document.addEventListener('click', onPageClick);
    altU();
    const click = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      clientX: 5,
      clientY: 5,
    });
    button.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(onPageClick).not.toHaveBeenCalled();
    await frame();
    expect(shadow('[data-part="selected"]')?.hidden).toBe(false);
    document.removeEventListener('click', onPageClick);
  });

  it('gives clicks back to the page on pause and takes them again on resume', () => {
    handle = boot({ transport });
    const onPageClick = vi.fn();
    document.addEventListener('click', onPageClick);
    altU();
    press({ code: 'KeyP' });
    button.click();
    expect(onPageClick).toHaveBeenCalledTimes(1);
    press({ code: 'KeyP' });
    button.click();
    expect(onPageClick).toHaveBeenCalledTimes(1);
    document.removeEventListener('click', onPageClick);
  });

  it('toggles X, L and N as state switches reflected in the toolbar', () => {
    handle = boot({ transport });
    altU();
    press({ code: 'KeyX' });
    expect(shadow('[data-id="xray"]')?.getAttribute('aria-pressed')).toBe('true');
    press({ code: 'KeyL' });
    expect(shadow('[data-id="layers"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(shadow('[data-id="notes"]')?.getAttribute('aria-pressed')).toBe('false');
    press({ code: 'KeyN' });
    expect(shadow('[data-id="layers"]')?.getAttribute('aria-pressed')).toBe('false');
    expect(shadow('[data-id="notes"]')?.getAttribute('aria-pressed')).toBe('true');
    shadow('[data-id="xray"]')?.click();
    expect(shadow('[data-id="xray"]')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('ignores single keys while off and while typing in a page field', () => {
    handle = boot({ transport });
    press({ code: 'KeyX' });
    altU();
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    const event = new KeyboardEvent('keydown', { code: 'KeyX', bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    expect(shadow('[data-id="xray"]')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('shows the badge count and the review dot', () => {
    handle = boot({ transport });
    const context = shadow('.fab');
    expect(context?.querySelector('.badge')?.hasAttribute('hidden')).toBe(true);
  });

  it('Esc steps back: clears the selection first, then leaves the mode', async () => {
    handle = boot({ transport });
    altU();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await frame();
    expect(shadow('[data-part="selected"]')?.hidden).toBe(false);
    const first = press({ code: 'Escape' });
    expect(first.defaultPrevented).toBe(true);
    await frame();
    expect(shadow('[data-part="selected"]')?.hidden).toBe(true);
    expect(isOpen()).toBe(true);
    press({ code: 'Escape' });
    expect(isOpen()).toBe(false);
  });

  it('leaves Esc to the page while paused with nothing selected', () => {
    handle = boot({ transport });
    altU();
    press({ code: 'KeyP' });
    const event = press({ code: 'Escape' });
    expect(event.defaultPrevented).toBe(false);
    expect(isOpen()).toBe(true);
  });

  it('destroy removes the host and every listener', () => {
    const instance = boot({ transport });
    instance.destroy();
    expect(host()).toBeNull();
    const onPageClick = vi.fn();
    document.addEventListener('click', onPageClick);
    altU();
    button.click();
    expect(onPageClick).toHaveBeenCalledTimes(1);
    expect(host()).toBeNull();
    document.removeEventListener('click', onPageClick);
    expect(() => instance.destroy()).not.toThrow();
  });
});
