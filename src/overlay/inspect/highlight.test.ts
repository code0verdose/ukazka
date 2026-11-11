// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frame, mountInspect, move, setRect } from './inspect.test-helpers';

let bundle: ReturnType<typeof mountInspect>;
let stack: Element[];
const byId = (id: string) => document.getElementById(id) as HTMLElement;

function part(name: string): HTMLElement {
  return bundle.ctx.root.querySelector(`[data-part="${name}"]`) as HTMLElement;
}

const anim = () => bundle.ctx.root.querySelector('.hl')?.getAttribute('data-anim');

function fakeStyle(values: Record<string, string>): CSSStyleDeclaration {
  return new Proxy({} as CSSStyleDeclaration, { get: (_t, key) => values[String(key)] ?? '0px' });
}

beforeEach(() => {
  document.body.innerHTML = '<div id="one"></div><div id="two"></div>';
  setRect(byId('one'), { x: 100, y: 120, width: 200, height: 80 });
  setRect(byId('two'), { x: 400, y: 300, width: 50, height: 50 });
  setRect(document.body, { x: 0, y: 0, width: 1000, height: 800 });
  stack = [byId('one'), document.body];
  document.elementsFromPoint = vi.fn(() => stack);
  bundle = mountInspect();
  bundle.ctx.store.set({ mode: 'inspect' });
});

afterEach(() => {
  bundle.destroy();
  vi.restoreAllMocks();
});

async function hoverOne(): Promise<void> {
  move();
  await frame();
  await frame();
}

describe('hover highlight', () => {
  it('places the frame on the element and the first appearance does not glide', async () => {
    await hoverOne();
    const box = part('hover');
    expect(box.hidden).toBe(false);
    expect(box.style.transform).toBe('translate(100px, 120px)');
    expect(box.style.width).toBe('200px');
    expect(box.style.height).toBe('80px');
    expect(anim()).toBe('off');
  });

  it('glides only when the target changes', async () => {
    await hoverOne();
    stack = [byId('two'), document.body];
    move(2, 2);
    await frame();
    expect(part('hover').style.transform).toBe('translate(400px, 300px)');
    expect(anim()).toBe('on');
  });

  it('applies a scroll or layout shift of the same element at once', async () => {
    await hoverOne();
    stack = [byId('two'), document.body];
    move(2, 2);
    await frame();
    expect(anim()).toBe('on');
    setRect(byId('two'), { x: 400, y: 250, width: 50, height: 50 });
    await frame();
    expect(part('hover').style.transform).toBe('translate(400px, 250px)');
    expect(anim()).toBe('off');
  });

  it('keeps an in-flight glide alive while nothing moves', async () => {
    await hoverOne();
    stack = [byId('two'), document.body];
    move(2, 2);
    await frame();
    await frame();
    await frame();
    expect(anim()).toBe('on');
  });

  it('shows the parent outline and hides it when the parent is the root element', async () => {
    setRect(document.body, { x: 0, y: 0, width: 1000, height: 800 });
    await hoverOne();
    expect(part('parent').hidden).toBe(false);
    bundle.ctx.store.set({ hovered: document.documentElement });
    await frame();
    expect(part('parent').hidden).toBe(true);
  });

  it('draws margin and padding zones around the frame', async () => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue(
      fakeStyle({
        marginTop: '10px',
        marginRight: '20px',
        marginBottom: '10px',
        marginLeft: '20px',
        paddingTop: '4px',
        paddingRight: '4px',
        paddingBottom: '4px',
        paddingLeft: '4px',
        borderTopWidth: '1px',
        borderRightWidth: '1px',
        borderBottomWidth: '1px',
        borderLeftWidth: '1px',
      }),
    );
    await hoverOne();
    const margin = part('margin');
    expect(margin.hidden).toBe(false);
    expect(margin.style.transform).toBe('translate(80px, 110px)');
    expect(margin.style.width).toBe('240px');
    expect(margin.style.height).toBe('100px');
    expect(margin.style.borderWidth).toBe('10px 20px');
    const padding = part('padding');
    expect(padding.style.transform).toBe('translate(101px, 121px)');
    expect(padding.style.width).toBe('198px');
    expect(padding.style.borderWidth).toBe('4px');
  });

  it('leaves out zones that are empty', async () => {
    await hoverOne();
    expect(part('margin').hidden).toBe(true);
    expect(part('padding').hidden).toBe(true);
  });

  it('puts the label, component and size in the chip above the frame', async () => {
    await hoverOne();
    const chip = part('chip');
    expect(chip.hidden).toBe(false);
    expect(chip.textContent).toContain('div');
    expect(chip.textContent).toContain('200 × 80');
    expect(chip.style.transform).toBe('translate(100px, 112px)');
  });

  it('drops the chip below when there is no room above and keeps it there', async () => {
    setRect(byId('one'), { x: 100, y: 2, width: 200, height: 80 });
    await hoverOne();
    expect(part('chip').style.transform).toBe('translate(100px, 90px)');
    setRect(byId('one'), { x: 100, y: 200, width: 200, height: 80 });
    await frame();
    expect(part('chip').style.transform).toBe('translate(100px, 288px)');
  });

  it('updates the size in the chip when the element is resized', async () => {
    await hoverOne();
    setRect(byId('one'), { x: 100, y: 120, width: 321, height: 80 });
    await frame();
    expect(part('chip').textContent).toContain('321 × 80');
  });

  it('hides everything when the mode is switched off', async () => {
    await hoverOne();
    bundle.ctx.store.set({ mode: 'off' });
    await frame();
    expect(part('hover').hidden).toBe(true);
    expect(part('chip').hidden).toBe(true);
  });

  it('forgets an element that was removed from the page', async () => {
    await hoverOne();
    byId('one').remove();
    await frame();
    expect(bundle.ctx.store.get().hovered).toBeNull();
    expect(part('hover').hidden).toBe(true);
  });
});

describe('selected frame', () => {
  it('stays on the element and follows it without gliding', async () => {
    bundle.ctx.store.set({ selected: byId('two') });
    await frame();
    expect(part('selected').hidden).toBe(false);
    expect(part('selected').style.transform).toBe('translate(400px, 300px)');
    setRect(byId('two'), { x: 410, y: 300, width: 50, height: 50 });
    await frame();
    expect(part('selected').style.transform).toBe('translate(410px, 300px)');
    expect(part('selected').classList.contains('hl-animated')).toBe(false);
  });

  it('disappears when the selection is cleared and with a removed element', async () => {
    bundle.ctx.store.set({ selected: byId('two') });
    await frame();
    byId('two').remove();
    await frame();
    expect(bundle.ctx.store.get().selected).toBeNull();
    expect(part('selected').hidden).toBe(true);
  });
});

describe('chip of an element outside the free area', () => {
  it.each([
    ['above the screen', { x: 100, y: -300, width: 200, height: 80 }],
    ['below the screen', { x: 100, y: 900, width: 200, height: 80 }],
    ['left of the screen', { x: -500, y: 200, width: 200, height: 80 }],
    ['right of the screen', { x: 1500, y: 200, width: 200, height: 80 }],
    ['under the breadcrumb strip', { x: 100, y: 740, width: 200, height: 20 }],
  ])('hides the chip when the element is %s', async (_name, box) => {
    bundle.ctx.setInset('bottom', 40);
    await hoverOne();
    expect(part('chip').hidden).toBe(false);
    setRect(byId('one'), box);
    await frame();
    expect(part('chip').hidden).toBe(true);
  });

  it('hides the chip of an element wholly under a side panel', async () => {
    bundle.ctx.setInset('left', 340);
    setRect(byId('one'), { x: 0, y: 200, width: 200, height: 80 });
    await hoverOne();
    expect(part('chip').hidden).toBe(true);
  });

  it('keeps the chip while a part of the element is still in the free area', async () => {
    await hoverOne();
    setRect(byId('one'), { x: 100, y: -70, width: 200, height: 80 });
    await frame();
    expect(part('chip').hidden).toBe(false);
  });

  it('shows the chip again when the element comes back, without gliding there', async () => {
    await hoverOne();
    setRect(byId('one'), { x: 100, y: -300, width: 200, height: 80 });
    await frame();
    expect(part('chip').hidden).toBe(true);
    setRect(byId('one'), { x: 100, y: 300, width: 200, height: 80 });
    await frame();
    expect(part('chip').hidden).toBe(false);
    expect(part('chip').style.transform).toBe('translate(100px, 292px)');
    expect(anim()).toBe('off');
  });

  it('hides the chip when an element touches the free area only by an edge', async () => {
    await hoverOne();
    setRect(byId('one'), { x: 100, y: -80, width: 200, height: 80 });
    await frame();
    expect(part('chip').hidden).toBe(true);
  });
});

describe('chip and the reserved panels', () => {
  const chipX = () => Number(/translate\((-?[\d.]+)px/.exec(part('chip').style.transform)?.[1]);

  it('stays right of the left panel for an element at the left edge', async () => {
    setRect(byId('one'), { x: 0, y: 200, width: 400, height: 80 });
    bundle.ctx.setInset('left', 340);
    await hoverOne();
    expect(chipX()).toBeGreaterThanOrEqual(340);
  });

  it('moves out from under a panel that opens while the chip is shown', async () => {
    setRect(byId('one'), { x: 0, y: 200, width: 400, height: 80 });
    await hoverOne();
    bundle.ctx.setInset('left', 340);
    await frame();
    expect(chipX()).toBeGreaterThanOrEqual(340);
  });
});
