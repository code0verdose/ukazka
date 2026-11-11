// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CRUMBS_HEIGHT } from './inspect.styles';
import { key, mountInspect } from './inspect.test-helpers';

let bundle: ReturnType<typeof mountInspect>;
const byId = (id: string) => document.getElementById(id) as HTMLElement;

function crumbs(): HTMLButtonElement[] {
  return [...bundle.ctx.root.querySelectorAll<HTMLButtonElement>('.crumbs button')];
}

const names = () => crumbs().map((c) => c.textContent);
const nav = () => bundle.ctx.root.querySelector('.crumbs') as HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '<div id="a"><div id="b"><div id="c"><i id="d"></i></div></div></div>';
  bundle = mountInspect();
  bundle.ctx.store.set({ mode: 'inspect' });
});

afterEach(() => {
  bundle.destroy();
});

describe('breadcrumbs', () => {
  it('is empty until there is a target', () => {
    expect(nav().hasAttribute('data-empty')).toBe(true);
    expect(crumbs()).toHaveLength(0);
  });

  it('lists the ancestors from body down to the hovered element', () => {
    bundle.ctx.store.set({ hovered: byId('c') });
    expect(names()).toEqual(['body', 'div#a', 'div#b', 'div#c']);
    expect(nav().hasAttribute('data-empty')).toBe(false);
    expect(crumbs().at(-1)?.getAttribute('aria-current')).toBe('true');
  });

  it('is a named navigation landmark with a list', () => {
    bundle.ctx.store.set({ hovered: byId('c') });
    expect(nav().tagName).toBe('NAV');
    expect(nav().getAttribute('aria-label')).toBeTruthy();
    expect(nav().querySelector('ol > li > button')).not.toBeNull();
  });

  it('uses the selection when nothing is hovered', () => {
    bundle.ctx.store.set({ selected: byId('b') });
    expect(names()).toHaveLength(3);
  });

  it('keeps the deeper crumbs when walking up and moves the current marker', () => {
    bundle.ctx.store.set({ hovered: byId('d') });
    expect(crumbs()).toHaveLength(5);
    key('ArrowUp');
    expect(crumbs()).toHaveLength(5);
    expect(crumbs()[3]?.getAttribute('aria-current')).toBe('true');
    expect(crumbs()[4]?.hasAttribute('data-deeper')).toBe(true);
  });

  it('previews on hover and selects on click', () => {
    const picked = vi.fn();
    bundle.ctx.events.on('pick', picked);
    bundle.ctx.store.set({ hovered: byId('d') });
    const second = crumbs()[1] as HTMLButtonElement;
    second.dispatchEvent(new Event('pointerenter'));
    expect(bundle.ctx.store.get().hovered).toBe(byId('a'));
    second.click();
    expect(bundle.ctx.store.get().selected).toBe(byId('a'));
    expect(picked).toHaveBeenCalledWith({ element: byId('a') });
  });

  it('does not rebuild under the cursor while previewing and restores the hover on leave', () => {
    bundle.ctx.store.set({ hovered: byId('d') });
    nav().dispatchEvent(new Event('pointerenter'));
    crumbs()[1]?.dispatchEvent(new Event('pointerenter'));
    expect(crumbs()).toHaveLength(5);
    nav().dispatchEvent(new Event('pointerleave'));
    expect(bundle.ctx.store.get().hovered).toBe(byId('d'));
  });

  it('previews on keyboard focus too', () => {
    bundle.ctx.store.set({ hovered: byId('d') });
    crumbs()[2]?.dispatchEvent(new Event('focus'));
    expect(bundle.ctx.store.get().hovered).toBe(byId('b'));
  });

  it('folds the middle of a long chain', () => {
    let html = '<i id="leaf"></i>';
    for (let i = 0; i < 14; i++) html = `<div>${html}</div>`;
    document.body.innerHTML = html;
    bundle.ctx.store.set({ hovered: byId('leaf') });
    expect(crumbs().length).toBeLessThanOrEqual(8);
    expect(nav().querySelector('li.gap')).not.toBeNull();
    expect(crumbs()[0]?.textContent).toBe('body');
  });

  it('reserves room at the bottom while the mode is on and releases it after', () => {
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-bottom')).toBe(`${CRUMBS_HEIGHT}px`);
    bundle.ctx.store.set({ mode: 'off' });
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-bottom')).toBe('0px');
    expect(nav().hasAttribute('data-empty')).toBe(true);
  });

  it('keeps page-derived text out of markup', () => {
    document.body.innerHTML =
      '<div id="x" class="a&quot;&gt;&lt;img src=x onerror=alert(1)"></div>';
    bundle.ctx.store.set({ hovered: byId('x') });
    expect(nav().querySelector('img')).toBeNull();
  });
});
