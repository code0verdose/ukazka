// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setupInspect } from '../inspect';
import { setupLayers } from '../layers';
import { attachKeyboard } from './keyboard.controller';
import { type ContextBundle, createOverlayContext } from './overlay-context.service';
import { registerToggles } from './toggles.controller';

let bundle: ContextBundle;
let picks: Element[];

const rows = () => [...bundle.ctx.root.querySelectorAll<HTMLElement>('[role="treeitem"]')];

function press(target: Element, code: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    code,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  target.dispatchEvent(event);
  return event;
}

beforeEach(async () => {
  document.body.innerHTML = '<div id="a"></div><div id="b"></div>';
  picks = [];
  bundle = createOverlayContext({ transport: undefined as never });
  const { ctx } = bundle;
  attachKeyboard(bundle);
  registerToggles(ctx);
  setupInspect(ctx);
  setupLayers(ctx);
  ctx.events.on('pick', ({ element }) => picks.push(element));
  ctx.store.set({ mode: 'inspect', panel: 'layers', selected: document.getElementById('a') });
  await new Promise((resolve) => setTimeout(resolve, 50));
});

afterEach(() => {
  bundle.destroy();
});

describe('layer tree keys while inspecting', () => {
  it('moves focus to the next row and leaves the page selection alone', () => {
    const list = rows();
    const at = list.findIndex((row) => row.getAttribute('tabindex') === '0');
    expect(at).toBeGreaterThanOrEqual(0);
    const before = bundle.ctx.store.get().selected;
    const event = press(list[at] as HTMLElement, 'ArrowDown');
    expect(event.defaultPrevented).toBe(true);
    expect(rows()[at + 1]?.getAttribute('tabindex')).toBe('0');
    expect(bundle.ctx.store.get().selected).toBe(before);
  });

  it('picks once on Enter', () => {
    const active = rows().find((row) => row.getAttribute('tabindex') === '0') as HTMLElement;
    press(active, 'Enter');
    expect(picks).toHaveLength(1);
  });

  it('still toggles the x-ray with X', () => {
    const active = rows().find((row) => row.getAttribute('tabindex') === '0') as HTMLElement;
    expect(bundle.ctx.store.get().xray).toBe(false);
    press(active, 'KeyX');
    expect(bundle.ctx.store.get().xray).toBe(true);
  });
});
