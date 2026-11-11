// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotesTransport } from '../transport';
import { mountDock } from './dock.view';
import { type ContextBundle, createOverlayContext } from './overlay-context.service';
import { registerToggles } from './toggles.controller';

const transport: NotesTransport = {
  kind: 'http',
  capabilities: { live: false, attachments: false, screenshot: false },
  list: async () => [],
  create: vi.fn(),
  act: vi.fn(),
  subscribe: () => () => {},
  attachmentUrl: (file) => file,
};

let bundle: ContextBundle;
const q = <T extends HTMLElement = HTMLElement>(selector: string) =>
  bundle.ctx.root.querySelector(selector) as T;
const all = (selector: string) => [...bundle.ctx.root.querySelectorAll<HTMLElement>(selector)];

beforeEach(() => {
  localStorage.clear();
  bundle = createOverlayContext({ transport });
  mountDock(bundle);
  registerToggles(bundle.ctx);
});

afterEach(() => {
  bundle.destroy();
  vi.unstubAllGlobals();
});

describe('floating button', () => {
  it('is a real button with an accessible name', () => {
    expect(q('.fab').tagName).toBe('BUTTON');
    expect(q('.fab').getAttribute('aria-label')).toBe('Включить режим отладки');
  });

  it('every toolbar control is a typed button with a name', () => {
    bundle.ctx.store.set({ mode: 'inspect' });
    const buttons = all('.bar button');
    expect(buttons.length).toBeGreaterThan(3);
    for (const button of buttons) {
      expect(button.getAttribute('type')).toBe('button');
      expect(button.getAttribute('aria-label')).toBeTruthy();
    }
  });

  it('sorts toolbar buttons by their order, also when added later', () => {
    bundle.ctx.toolbar.add({ id: 'first', label: 'Первая', icon: 'note', order: 1, onClick() {} });
    expect(all('.buttons button')[0]?.dataset.id).toBe('first');
  });

  it('removes a toolbar button when its registration is removed', () => {
    const remove = bundle.ctx.toolbar.add({
      id: 'temp',
      label: 'Временная',
      icon: 'note',
      order: 99,
      onClick() {},
    });
    remove();
    expect(q('[data-id="temp"]')).toBeNull();
  });

  it('swaps the icon of a pressed button but keeps its name', () => {
    bundle.ctx.toolbar.add({
      id: 'flip',
      label: 'Переключить',
      icon: 'pause',
      pressedIcon: 'play',
      order: 5,
      pressed: (state) => state.xray,
      onClick() {},
    });
    const before = q('[data-id="flip"]').innerHTML;
    bundle.ctx.store.set({ mode: 'inspect', xray: true });
    expect(q('[data-id="flip"]').innerHTML).not.toBe(before);
    expect(q('[data-id="flip"]').getAttribute('aria-label')).toBe('Переключить');
  });
});

describe('badge', () => {
  it('shows the count, the review dot and mentions both in the name', () => {
    bundle.ctx.setBadge(3, true);
    expect(q('.fab .badge').hidden).toBe(false);
    expect(q('.fab .badge').textContent).toBe('3');
    expect(q('.fab .dot').hidden).toBe(false);
    const name = q('.fab').getAttribute('aria-label') ?? '';
    expect(name).toContain('3');
    expect(name).toContain('проверку');
    expect(q('[data-id="notes"] .badge').textContent).toBe('3');
  });

  it('is hidden at zero and caps big numbers', () => {
    bundle.ctx.setBadge(0, false);
    expect(q('.fab .badge').hidden).toBe(true);
    expect(q('.fab .dot').hidden).toBe(true);
    bundle.ctx.setBadge(250, false);
    expect(q('.fab .badge').textContent).toBe('99+');
  });
});

describe('copy command', () => {
  it('puts the agent command on the clipboard and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    bundle.ctx.store.set({ mode: 'inspect' });
    q('[data-id="copy"]').click();
    await Promise.resolve();
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith('/ukazka');
    expect(q('[role="status"]').textContent).toBe('Команда скопирована');
  });

  it('reports a failure instead of pretending', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    bundle.ctx.store.set({ mode: 'inspect' });
    q('[data-id="copy"]').click();
    await Promise.resolve();
    await Promise.resolve();
    expect(q('[role="status"]').textContent).toBe('Не удалось скопировать команду');
  });
});

describe('tooltip', () => {
  it('lives outside the translucent toolbar, so the toolbar opacity does not multiply into it', () => {
    expect(q('.uk-tip').closest('.dock')).toBeNull();
  });

  it('shows the name and the key on hover and hides on leave', () => {
    bundle.ctx.store.set({ mode: 'inspect' });
    const xray = q('[data-id="xray"]');
    xray.dispatchEvent(new Event('pointerenter'));
    expect(q('.uk-tip').hidden).toBe(false);
    expect(q('.uk-tip').textContent).toContain('Рентген');
    expect(q('.uk-tip kbd').textContent).toBe('X');
    xray.dispatchEvent(new Event('pointerleave'));
    expect(q('.uk-tip').hidden).toBe(true);
  });

  it('shows the toggle hotkey on the floating button', () => {
    q('.fab').dispatchEvent(new Event('pointerenter'));
    expect(q('.uk-tip kbd').textContent).toBe('Alt+U');
  });
});

describe('dragging', () => {
  function stubRect(box: { x: number; y: number; width: number; height: number }): void {
    q('.dock').getBoundingClientRect = () =>
      ({
        ...box,
        left: box.x,
        top: box.y,
        right: box.x + box.width,
        bottom: box.y + box.height,
      }) as DOMRect;
  }

  function pointer(target: HTMLElement, type: string, x: number, y: number): void {
    target.dispatchEvent(
      new MouseEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true }),
    );
  }

  it('snaps to the nearest corner on release and remembers it', async () => {
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 800);
    stubRect({ x: 944, y: 744, width: 40, height: 40 });
    const fab = q('.fab');
    pointer(fab, 'pointerdown', 960, 760);
    pointer(fab, 'pointermove', 400, 300);
    pointer(fab, 'pointermove', 100, 100);
    pointer(fab, 'pointerup', 100, 100);
    expect(q('.dock').getAttribute('data-corner')).toBe('tl');
    expect(localStorage.getItem('ukazka:dock-corner')).toBe('tl');
    expect(q('.dock').style.transform).toBe('');
  });

  it('swallows the click that ends a drag but not a plain click', async () => {
    stubRect({ x: 944, y: 744, width: 40, height: 40 });
    const fab = q('.fab');
    pointer(fab, 'pointerdown', 960, 760);
    pointer(fab, 'pointermove', 800, 600);
    pointer(fab, 'pointerup', 800, 600);
    fab.click();
    expect(bundle.ctx.store.get().mode).toBe('off');
    await new Promise((resolve) => setTimeout(resolve, 5));
    fab.click();
    expect(bundle.ctx.store.get().mode).toBe('inspect');
  });

  it('treats a tiny movement as a click', () => {
    stubRect({ x: 944, y: 744, width: 40, height: 40 });
    const fab = q('.fab');
    pointer(fab, 'pointerdown', 960, 760);
    pointer(fab, 'pointermove', 961, 761);
    pointer(fab, 'pointerup', 961, 761);
    fab.click();
    expect(bundle.ctx.store.get().mode).toBe('inspect');
    expect(q('.dock').getAttribute('data-corner')).toBe('br');
  });

  it('starts from the remembered corner', () => {
    bundle.destroy();
    localStorage.setItem('ukazka:dock-corner', 'bl');
    bundle = createOverlayContext({ transport });
    mountDock(bundle);
    expect(q('.dock').getAttribute('data-corner')).toBe('bl');
  });
});

describe('context helpers', () => {
  it('knows its own nodes', () => {
    const inside = document.createElement('div');
    bundle.ctx.layers.popovers.append(inside);
    expect(bundle.ctx.isOverlayNode(inside)).toBe(true);
    expect(bundle.ctx.isOverlayNode(bundle.ctx.host)).toBe(true);
    expect(bundle.ctx.isOverlayNode(document.body)).toBe(false);
    expect(bundle.ctx.isOverlayNode(null)).toBe(false);
  });

  it('reserves room at an edge through a CSS variable', () => {
    bundle.ctx.setInset('right', 340);
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-right')).toBe('340px');
  });

  it('stacks the layers bottom to top in the documented order', () => {
    const order = [...bundle.ctx.root.querySelectorAll<HTMLElement>('.layer')].map(
      (layer) => layer.dataset.layer,
    );
    expect(order).toEqual(['canvas', 'highlight', 'pins', 'panels', 'popovers', 'chrome']);
  });

  it('places popovers against the window', () => {
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 800);
    const result = bundle.ctx.place(
      { x: 100, y: 100, width: 50, height: 40 },
      { width: 200, height: 100 },
    );
    expect(result.side).toBe('right');
  });

  it('places popovers inside the window minus the reserved insets', () => {
    vi.stubGlobal('innerWidth', 1000);
    vi.stubGlobal('innerHeight', 800);
    bundle.ctx.setInset('left', 340);
    bundle.ctx.setInset('right', 380);
    bundle.ctx.setInset('bottom', 34);
    const size = { width: 200, height: 100 };
    const result = bundle.ctx.place({ x: 0, y: 760, width: 50, height: 30 }, size);
    expect(result.x).toBeGreaterThanOrEqual(340);
    expect(result.x + size.width).toBeLessThanOrEqual(1000 - 380);
    expect(result.y + size.height).toBeLessThanOrEqual(800 - 34);
  });

  it('falls back to the default accent for an invalid color', () => {
    bundle.destroy();
    vi.stubGlobal('CSS', { supports: () => false });
    bundle = createOverlayContext({ transport, accent: 'not a color' });
    expect(bundle.ctx.config.accent).toBe('#3d7bff');
  });

  it('keeps the idle opacity in the config', () => {
    expect(bundle.ctx.config.idleOpacity).toBe(0.5);
    bundle.destroy();
    bundle = createOverlayContext({ transport, idleOpacity: 1 });
    expect(bundle.ctx.config.idleOpacity).toBe(1);
  });

  it('falls back to the default hotkey when the given one has no key', () => {
    bundle.destroy();
    bundle = createOverlayContext({ transport, hotkey: 'Alt+' });
    expect(bundle.ctx.config.hotkey).toBe('Alt+U');
  });

  it('runs cleanups in reverse order on destroy', () => {
    const order: number[] = [];
    bundle.ctx.onDestroy(() => order.push(1));
    bundle.ctx.onDestroy(() => order.push(2));
    bundle.destroy();
    expect(order).toEqual([2, 1]);
  });

  it('keeps destroying when a cleanup throws', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const after = vi.fn();
    bundle.ctx.onDestroy(after);
    bundle.ctx.onDestroy(() => {
      throw new Error('boom');
    });
    bundle.destroy();
    expect(after).toHaveBeenCalled();
    expect(document.querySelector('ukazka-root')).toBeNull();
    error.mockRestore();
  });
});
