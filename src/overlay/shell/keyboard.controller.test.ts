// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { attachKeyboard } from './keyboard.controller';
import { type ContextBundle, createOverlayContext } from './overlay-context.service';

let bundle: ContextBundle;
let row: HTMLElement;
let outside: HTMLElement;
let run: ReturnType<typeof vi.fn>;

function press(target: HTMLElement, code: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    code,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  target.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  document.body.innerHTML = '<button id="out">page</button>';
  outside = document.getElementById('out') as HTMLElement;
  bundle = createOverlayContext({ transport: undefined as never });
  document.body.append(bundle.ctx.root.host);
  const tree = document.createElement('div');
  tree.setAttribute('data-own-keys', 'ArrowDown Enter');
  row = document.createElement('div');
  tree.append(row);
  bundle.ctx.root.append(tree);
  attachKeyboard(bundle);
  run = vi.fn(() => true);
  for (const code of ['ArrowDown', 'ArrowUp', 'KeyX']) {
    bundle.ctx.keys.add({ code, run: run as never });
  }
  bundle.ctx.store.set({ mode: 'inspect' });
});

afterEach(() => {
  bundle.destroy();
});

describe('own keys of a focused widget', () => {
  it('lets keys listed in data-own-keys of an ancestor reach the widget', () => {
    const event = press(row, 'ArrowDown');
    expect(run).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('keeps handling keys the ancestor does not list', () => {
    press(row, 'ArrowUp');
    press(row, 'KeyX');
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('keeps handling the same key outside the widget', () => {
    const event = press(outside, 'ArrowDown');
    expect(run).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('does not affect Escape', () => {
    const stop = bundle.ctx.onEscape(() => true, 1);
    const event = press(row, 'Escape');
    expect(event.defaultPrevented).toBe(true);
    stop();
  });
});
