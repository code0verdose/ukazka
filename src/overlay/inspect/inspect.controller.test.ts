// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frame, key, mountInspect, move } from './inspect.test-helpers';

let bundle: ReturnType<typeof mountInspect>;
let stack: Element[];
const byId = (id: string) => document.getElementById(id) as HTMLElement;

beforeEach(() => {
  document.body.innerHTML = `
    <main id="main">
      <section id="a"><p id="a1"><span id="deep"></span></p><p id="a2"></p></section>
      <section id="b"></section>
    </main>`;
  stack = [byId('deep'), byId('a1'), byId('a'), byId('main'), document.body];
  document.elementsFromPoint = vi.fn(() => stack);
  bundle = mountInspect();
  bundle.ctx.store.set({ mode: 'inspect' });
});

afterEach(() => {
  bundle.destroy();
});

const state = () => bundle.ctx.store.get();

describe('hover', () => {
  it('follows the pointer and does at most one hit test per frame', async () => {
    move(1, 1);
    move(2, 2);
    move(3, 3);
    await frame();
    expect(state().hovered).toBe(byId('deep'));
    expect(document.elementsFromPoint).toHaveBeenCalledTimes(1);
    expect(document.elementsFromPoint).toHaveBeenCalledWith(3, 3);
  });

  it('does nothing before the mode is on', async () => {
    bundle.ctx.store.set({ mode: 'off' });
    move();
    await frame();
    expect(state().hovered).toBeNull();
  });

  it('freezes on the last element while the pointer is over the overlay', async () => {
    move();
    await frame();
    stack = [bundle.ctx.host, byId('b'), document.body];
    move(9, 9);
    await frame();
    expect(state().hovered).toBe(byId('deep'));
  });

  it('keeps the old target when nothing selectable is under the pointer', async () => {
    move();
    await frame();
    stack = [];
    move(5, 5);
    await frame();
    expect(state().hovered).toBe(byId('deep'));
  });

  it('is cleared when the mode goes off', async () => {
    move();
    await frame();
    bundle.ctx.store.set({ mode: 'off' });
    expect(state().hovered).toBeNull();
  });
});

describe('depth navigation by keyboard', () => {
  beforeEach(async () => {
    move();
    await frame();
  });

  it('ArrowUp goes to the parent and ArrowDown retraces the path', () => {
    expect(key('ArrowUp').defaultPrevented).toBe(true);
    expect(state().hovered).toBe(byId('a1'));
    key('ArrowUp');
    expect(state().hovered).toBe(byId('a'));
    key('ArrowDown');
    expect(state().hovered).toBe(byId('a1'));
    key('ArrowDown');
    expect(state().hovered).toBe(byId('deep'));
  });

  it('ArrowDown without a remembered path goes to the first child', () => {
    key('ArrowUp');
    key('ArrowLeft');
    key('ArrowDown');
    expect(state().hovered).toBe(byId('deep'));
  });

  it('ArrowRight and ArrowLeft move between siblings and stop at the ends', () => {
    key('ArrowUp');
    key('ArrowRight');
    expect(state().hovered).toBe(byId('a2'));
    key('ArrowRight');
    expect(state().hovered).toBe(byId('a2'));
    key('ArrowLeft');
    expect(state().hovered).toBe(byId('a1'));
  });

  it('keeps the keyboard choice while the pointer stays on the same element', async () => {
    key('ArrowUp');
    move(2, 2);
    await frame();
    expect(state().hovered).toBe(byId('a1'));
  });

  it('gives control back to the pointer when it moves onto another element', async () => {
    key('ArrowUp');
    stack = [byId('a2'), byId('a'), document.body];
    move(8, 8);
    await frame();
    expect(state().hovered).toBe(byId('a2'));
  });

  it('starts from the selection when nothing is hovered', () => {
    bundle.ctx.store.set({ hovered: null, selected: byId('a1') });
    key('ArrowUp');
    expect(state().hovered).toBe(byId('a'));
  });

  it('leaves arrow keys alone when there is nothing to navigate from', () => {
    bundle.ctx.store.set({ hovered: null, selected: null });
    expect(key('ArrowUp').defaultPrevented).toBe(false);
  });

  it('ignores keys while a page text field has focus', () => {
    const input = document.createElement('input');
    document.body.append(input);
    const event = new KeyboardEvent('keydown', {
      code: 'ArrowUp',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);
    expect(state().hovered).toBe(byId('deep'));
  });

  it('does not navigate while paused', () => {
    key('KeyP');
    expect(state().mode).toBe('paused');
    expect(key('ArrowUp').defaultPrevented).toBe(false);
  });
});

describe('picking', () => {
  it('a click selects the highlighted element and emits pick', async () => {
    const picked = vi.fn();
    bundle.ctx.events.on('pick', picked);
    move();
    await frame();
    byId('deep').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(state().selected).toBe(byId('deep'));
    expect(picked).toHaveBeenCalledWith({ element: byId('deep') });
  });

  it('a click picks what is highlighted after keyboard navigation', async () => {
    move();
    await frame();
    key('ArrowUp');
    byId('deep').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(state().selected).toBe(byId('a1'));
  });

  it('Enter selects the current element and emits pick', async () => {
    const picked = vi.fn();
    bundle.ctx.events.on('pick', picked);
    move();
    await frame();
    key('ArrowUp');
    expect(key('Enter').defaultPrevented).toBe(true);
    expect(state().selected).toBe(byId('a1'));
    expect(picked).toHaveBeenCalledWith({ element: byId('a1') });
  });

  it('Enter with nothing to pick is left to the page', () => {
    expect(key('Enter').defaultPrevented).toBe(false);
  });

  it.each([
    'mousedown',
    'mouseup',
    'pointerdown',
    'pointerup',
    'dblclick',
    'contextmenu',
    'submit',
  ])('swallows %s', async (type) => {
    const onPage = vi.fn();
    document.addEventListener(type, onPage);
    const event = new Event(type, { bubbles: true, cancelable: true });
    byId('b').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onPage).not.toHaveBeenCalled();
    document.removeEventListener(type, onPage);
  });

  it('lets events inside the overlay through', () => {
    const inside = document.createElement('button');
    bundle.ctx.layers.chrome.append(inside);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });
    inside.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('Enter on an overlay button is left to the button', () => {
    const inside = document.createElement('button');
    bundle.ctx.layers.chrome.append(inside);
    const event = new KeyboardEvent('keydown', {
      code: 'Enter',
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    bundle.ctx.store.set({ hovered: byId('a') });
    inside.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('Esc', () => {
  it('runs higher priority handlers first, then clears the selection, then leaves the mode', () => {
    const closeWindow = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
    bundle.ctx.onEscape(closeWindow, 10);
    bundle.ctx.store.set({ selected: byId('a') });

    key('Escape');
    expect(state().selected).toBe(byId('a'));
    expect(state().mode).toBe('inspect');

    key('Escape');
    expect(state().selected).toBeNull();
    expect(state().mode).toBe('inspect');

    key('Escape');
    expect(state().mode).toBe('off');
  });

  it('an unregistered Esc handler stops being called', () => {
    const handler = vi.fn(() => true);
    const off = bundle.ctx.onEscape(handler, 5);
    off();
    key('Escape');
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('pause', () => {
  it('P pauses and resumes, and pausing drops the hover but keeps the selection', async () => {
    move();
    await frame();
    bundle.ctx.store.set({ selected: byId('a') });
    key('KeyP');
    expect(state().mode).toBe('paused');
    expect(state().hovered).toBeNull();
    expect(state().selected).toBe(byId('a'));
    key('KeyP');
    expect(state().mode).toBe('inspect');
  });

  it('the toolbar button pauses too', () => {
    const pause = bundle.ctx.toolbar.list().find((b) => b.id === 'pause');
    pause?.onClick();
    expect(state().mode).toBe('paused');
    expect(pause?.pressed?.(state())).toBe(true);
  });

  it('the select button resumes picking', () => {
    key('KeyP');
    bundle.ctx.toolbar
      .list()
      .find((b) => b.id === 'select')
      ?.onClick();
    expect(state().mode).toBe('inspect');
  });
});
