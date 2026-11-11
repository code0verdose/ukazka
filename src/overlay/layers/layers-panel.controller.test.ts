// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createOverlayContext } from '../shell/overlay-context.service';
import { PANEL_WIDTH, ROW_HEIGHT } from './layers.constant';
import { createLayersPanelController } from './layers-panel.controller';

const byId = (id: string) => document.getElementById(id) as HTMLElement;

let observers: Array<{ observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }>;
let notify: Array<(records: unknown[]) => void>;
let bundle: ReturnType<typeof createOverlayContext>;
let controller: ReturnType<typeof createLayersPanelController>;
let scrollTo: ReturnType<typeof vi.fn>;
let picks: Element[];

const root = () => bundle.ctx.root;
const panel = () => root().querySelector('.lp') as HTMLElement;
const scroller = () => root().querySelector('.lp-scroll') as HTMLElement;
const rows = () => [...root().querySelectorAll<HTMLElement>('[role="treeitem"]')];
const label = (row: HTMLElement) => row.querySelector('.lp-tag')?.textContent ?? '';
const rowFor = (id: string) =>
  rows().find((row) => row.querySelector('.lp-name')?.textContent === `#${id}`) as HTMLElement;
const labels = () => rows().map((row) => row.querySelector('.lp-name')?.textContent || label(row));

async function settle(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms + 40);
}

function openPanel(): Promise<void> {
  bundle.ctx.store.set({ mode: 'inspect', panel: 'layers' });
  return settle();
}

function key(target: HTMLElement, code: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function pointer(target: HTMLElement, type: string): void {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true }));
}

beforeEach(() => {
  vi.useFakeTimers();
  observers = [];
  notify = [];
  picks = [];
  scrollTo = vi.fn();
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
      constructor(callback: (records: unknown[]) => void) {
        notify.push(callback);
        observers.push(this);
      }
    },
  );
  document.body.innerHTML = `
    <div id="a"><p id="a1"><b id="deep">x</b></p><p id="a2">Hello &lt;img src=x onerror=boom&gt;</p></div>
    <div id="b"></div>
    <div id="list"></div>`;
  bundle = createOverlayContext({ transport: undefined as never });
  bundle.ctx.events.on('pick', ({ element }) => picks.push(element));
  controller = createLayersPanelController(bundle.ctx);
  const box = scroller();
  Object.defineProperty(box, 'clientHeight', { value: 240, configurable: true });
  box.scrollTo = scrollTo as never;
});

afterEach(() => {
  controller.destroy();
  bundle.destroy();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('closed', () => {
  it('watches nothing and reserves no room', async () => {
    bundle.ctx.store.set({ mode: 'inspect' });
    await settle(500);
    expect(observers).toHaveLength(0);
    expect(panel().hasAttribute('data-open')).toBe(false);
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-left')).toBe('');
    expect(rows()).toHaveLength(0);
  });
});

describe('opening', () => {
  beforeEach(openPanel);

  it('slides in, reserves the panel width on the left and shows the tree', () => {
    expect(panel().hasAttribute('data-open')).toBe(true);
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-left')).toBe(`${PANEL_WIDTH}px`);
    expect(root().querySelector('[role="tree"]')).not.toBeNull();
    expect(labels()).toEqual(['html', 'body', '#a', '#b', '#list']);
  });

  it('declares the keys the tree handles itself', () => {
    const tree = root().querySelector('[role="tree"]');
    expect(tree?.getAttribute('data-own-keys')?.split(' ')).toContain('ArrowDown');
  });

  it('has a heading and a named close button', () => {
    expect(root().querySelector('aside h2')?.textContent).toBe('Слои');
    const close = root().querySelector<HTMLButtonElement>('.lp-close');
    expect(close?.getAttribute('aria-label')).toBeTruthy();
    expect(close?.type).toBe('button');
  });

  it('describes rows for assistive technology', () => {
    const a = rowFor('a');
    expect(a.getAttribute('aria-level')).toBe('3');
    expect(a.getAttribute('aria-expanded')).toBe('false');
    expect(a.getAttribute('aria-posinset')).toBe('1');
    expect(a.getAttribute('aria-setsize')).toBe('3');
    expect(rowFor('b').hasAttribute('aria-expanded')).toBe(false);
  });

  it('puts exactly one row into the tab order', () => {
    expect(rows().filter((row) => row.getAttribute('tabindex') === '0')).toHaveLength(1);
  });

  it('closing hides it, releases the room and stops watching', async () => {
    const watcher = observers[0];
    bundle.ctx.store.set({ panel: 'none' });
    await settle(300);
    expect(panel().hasAttribute('data-open')).toBe(false);
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-left')).toBe('0px');
    expect(watcher?.disconnect).toHaveBeenCalled();
    expect(rows()).toHaveLength(0);
    notify[0]?.([{ target: document.body }]);
    await settle(500);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('the close button closes it', () => {
    root().querySelector<HTMLButtonElement>('.lp-close')?.click();
    expect(bundle.ctx.store.get().panel).toBe('none');
  });

  it('leaving the mode closes it', async () => {
    bundle.ctx.store.set({ mode: 'off' });
    await settle(300);
    expect(panel().hasAttribute('data-open')).toBe(false);
  });
});

describe('lazy rows and the render window', () => {
  it('reads the children of a node only when it opens', async () => {
    await openPanel();
    expect(rowFor('a1')).toBeUndefined();
    pointer(rowFor('a').querySelector('.lp-twisty') as HTMLElement, 'click');
    await settle();
    expect(labels()).toEqual(['html', 'body', '#a', '#a1', '#a2', '#b', '#list']);
    expect(rowFor('a').getAttribute('aria-expanded')).toBe('true');
  });

  it('renders only the rows in the window of a long list', async () => {
    const list = byId('list');
    for (let i = 0; i < 1000; i++) list.append(document.createElement('i'));
    await openPanel();
    bundle.ctx.store.set({ selected: list });
    await settle();
    pointer(rowFor('list').querySelector('.lp-twisty') as HTMLElement, 'click');
    await settle();
    expect(rows().length).toBeLessThan(50);
    expect(rows().length).toBeGreaterThan(5);
    expect((root().querySelector('.lp-tree') as HTMLElement).style.height).toBe(
      `${1005 * ROW_HEIGHT}px`,
    );
  });

  it('shows other rows after scrolling', async () => {
    const list = byId('list');
    for (let i = 0; i < 1000; i++) list.append(document.createElement('i'));
    await openPanel();
    pointer(rowFor('list').querySelector('.lp-twisty') as HTMLElement, 'click');
    await settle();
    scroller().scrollTop = 600 * ROW_HEIGHT;
    scroller().dispatchEvent(new Event('scroll'));
    await settle();
    const indexes = rows().map((row) => row.style.transform);
    expect(indexes).toContain(`translateY(${600 * ROW_HEIGHT}px)`);
    expect(indexes).not.toContain('translateY(0px)');
    expect(rows().length).toBeLessThan(50);
  });
});

describe('text from the page', () => {
  it('is shown as text, never as markup', async () => {
    await openPanel();
    bundle.ctx.store.set({ selected: byId('a2') });
    await settle();
    expect(root().querySelector('img')).toBeNull();
    const text = rows()
      .map((row) => row.querySelector('.lp-text')?.textContent)
      .find((value) => value?.startsWith('Hello'));
    expect(text).toBe('Hello <img src=x onerror=boom>');
  });
});

describe('from the tree to the page', () => {
  beforeEach(openPanel);

  it('hovering a row hovers the element, leaving restores the previous one', () => {
    bundle.ctx.store.set({ hovered: byId('b') });
    const a = rowFor('a');
    pointer(a, 'pointerover');
    expect(bundle.ctx.store.get().hovered).toBe(byId('a'));
    pointer(root().querySelector('.lp-tree') as HTMLElement, 'pointerleave');
    expect(bundle.ctx.store.get().hovered).toBe(byId('b'));
  });

  it('clicking a row selects the element without moving the tree', async () => {
    pointer(rowFor('b'), 'click');
    await settle();
    expect(bundle.ctx.store.get().selected).toBe(byId('b'));
    expect(rowFor('b').getAttribute('aria-selected')).toBe('true');
    expect(scrollTo).not.toHaveBeenCalled();
    expect(picks).toEqual([]);
  });

  it('double click opens the comment', () => {
    pointer(rowFor('b'), 'dblclick');
    expect(picks).toEqual([byId('b')]);
    expect(bundle.ctx.store.get().selected).toBe(byId('b'));
  });

  it('Enter opens the comment for the focused row', () => {
    const b = rowFor('b');
    b.focus();
    key(b, 'Enter');
    expect(picks).toEqual([byId('b')]);
  });

  it('focusing a row hovers its element', () => {
    rowFor('b').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(bundle.ctx.store.get().hovered).toBe(byId('b'));
  });
});

describe('from the page to the tree', () => {
  beforeEach(openPanel);

  it('marks the hovered element’s row when it is visible and does not scroll', async () => {
    bundle.ctx.store.set({ hovered: byId('b') });
    await settle();
    expect(rowFor('b').hasAttribute('data-hover')).toBe(true);
    bundle.ctx.store.set({ hovered: byId('list') });
    await settle();
    expect(rowFor('b').hasAttribute('data-hover')).toBe(false);
    expect(rowFor('list').hasAttribute('data-hover')).toBe(true);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does not open or scroll for a hovered element that has no row', async () => {
    bundle.ctx.store.set({ hovered: byId('deep') });
    await settle();
    expect(rowFor('deep')).toBeUndefined();
    expect(byId('a').isConnected).toBe(true);
    expect(rowFor('a').getAttribute('aria-expanded')).toBe('false');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('opens the ancestors of a selected element', async () => {
    bundle.ctx.store.set({ selected: byId('deep') });
    await settle();
    expect(labels()).toEqual(['html', 'body', '#a', '#a1', '#deep', '#a2', '#b', '#list']);
    expect(rowFor('deep').getAttribute('aria-selected')).toBe('true');
  });

  it('scrolls smoothly to a selected row that is out of view', async () => {
    const list = byId('list');
    for (let i = 0; i < 300; i++)
      list.append(Object.assign(document.createElement('i'), { id: `i${i}` }));
    pointer(rowFor('list').querySelector('.lp-twisty') as HTMLElement, 'click');
    await settle();
    bundle.ctx.store.set({ selected: byId('i250') });
    await settle();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo.mock.calls[0]?.[0]).toMatchObject({ behavior: 'smooth' });
    const [options] = scrollTo.mock.calls[0] as [{ top: number }];
    const { top } = options;
    expect(top).toBeGreaterThan(200 * ROW_HEIGHT);
    expect(rowFor('i250')).toBeDefined();
  });

  it('does not scroll to a selected row that is already visible', async () => {
    bundle.ctx.store.set({ selected: byId('b') });
    await settle();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('clears the mark when the selection goes', async () => {
    bundle.ctx.store.set({ selected: byId('b') });
    await settle();
    bundle.ctx.store.set({ selected: null });
    await settle();
    expect(rowFor('b').getAttribute('aria-selected')).toBe('false');
  });
});

describe('keyboard', () => {
  beforeEach(openPanel);

  function focusRow(id: string): HTMLElement {
    const row = rowFor(id);
    row.focus();
    row.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    return row;
  }
  const focused = () => (root() as ShadowRoot).activeElement as HTMLElement | null;

  it('moves between rows with the arrows, Home and End', async () => {
    const a = focusRow('a');
    expect(key(a, 'ArrowDown').defaultPrevented).toBe(true);
    expect(focused()).toBe(rowFor('b'));
    key(focused() as HTMLElement, 'ArrowUp');
    expect(focused()).toBe(rowFor('a'));
    key(focused() as HTMLElement, 'End');
    expect(focused()).toBe(rowFor('list'));
    key(focused() as HTMLElement, 'Home');
    expect(label(focused() as HTMLElement)).toBe('html');
  });

  it('keeps one row in the tab order while moving', () => {
    key(focusRow('a'), 'ArrowDown');
    const tabbable = rows().filter((row) => row.getAttribute('tabindex') === '0');
    expect(tabbable).toEqual([rowFor('b')]);
  });

  it('opens with Right, steps into the children, closes with Left, returns to the parent', () => {
    key(focusRow('a'), 'ArrowRight');
    expect(rowFor('a').getAttribute('aria-expanded')).toBe('true');
    key(focused() as HTMLElement, 'ArrowRight');
    expect(focused()).toBe(rowFor('a1'));
    key(focused() as HTMLElement, 'ArrowLeft');
    expect(focused()).toBe(rowFor('a'));
    key(focused() as HTMLElement, 'ArrowLeft');
    expect(rowFor('a').getAttribute('aria-expanded')).toBe('false');
    expect(rowFor('a1')).toBeUndefined();
  });

  it('scrolls the focused row into the window', async () => {
    const list = byId('list');
    for (let i = 0; i < 200; i++)
      list.append(Object.assign(document.createElement('i'), { id: `k${i}` }));
    notify[0]?.([{ target: list }]);
    await settle(300);
    key(focusRow('list'), 'ArrowRight');
    key(focused() as HTMLElement, 'End');
    expect(scroller().scrollTop).toBeGreaterThan(0);
    expect(focused()?.isConnected).toBe(true);
    expect(rows().includes(focused() as HTMLElement)).toBe(true);
  });

  it('Escape in the panel closes it', () => {
    focusRow('a');
    expect(bundle.runEscape()).toBe(true);
    expect(bundle.ctx.store.get().panel).toBe('none');
  });

  it('Escape elsewhere is left alone', () => {
    expect(bundle.runEscape()).toBe(false);
    expect(bundle.ctx.store.get().panel).toBe('layers');
  });
});

describe('DOM changes', () => {
  beforeEach(openPanel);

  it('are picked up after a delay and keep the opened nodes', async () => {
    bundle.ctx.store.set({ selected: byId('deep') });
    await settle();
    const extra = document.createElement('section');
    extra.id = 'extra';
    byId('a').append(extra);
    notify[0]?.([{ target: byId('a') }]);
    await settle(50);
    expect(rowFor('extra')).toBeUndefined();
    await settle(200);
    expect(labels()).toEqual([
      'html',
      'body',
      '#a',
      '#a1',
      '#deep',
      '#a2',
      '#extra',
      '#b',
      '#list',
    ]);
  });

  it('keeps the first visible row in place when rows appear above it', async () => {
    const list = byId('list');
    for (let i = 0; i < 100; i++) list.append(document.createElement('i'));
    pointer(rowFor('a').querySelector('.lp-twisty') as HTMLElement, 'click');
    pointer(rowFor('list').querySelector('.lp-twisty') as HTMLElement, 'click');
    await settle();
    scroller().scrollTop = 48 * ROW_HEIGHT;
    scroller().dispatchEvent(new Event('scroll'));
    await settle();
    for (let i = 0; i < 3; i++) byId('a').append(document.createElement('u'));
    notify[0]?.([{ target: byId('a') }]);
    await settle(300);
    // Three rows appeared above the old position; the scroll moved with them.
    expect(scroller().scrollTop).toBe(48 * ROW_HEIGHT + 3 * ROW_HEIGHT);
  });

  it('are ignored when they come from the overlay itself', async () => {
    notify[0]?.([{ target: bundle.ctx.host }]);
    await settle(500);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('survive closing and opening again', async () => {
    bundle.ctx.store.set({ selected: byId('deep') });
    await settle();
    bundle.ctx.store.set({ panel: 'none' });
    await settle(300);
    bundle.ctx.store.set({ panel: 'layers' });
    await settle();
    expect(rowFor('deep')).toBeDefined();
  });
});

describe('destroy', () => {
  it('removes the panel and releases the room', async () => {
    await openPanel();
    controller.destroy();
    expect(root().querySelector('.lp')).toBeNull();
    expect(bundle.ctx.host.style.getPropertyValue('--uk-inset-left')).toBe('0px');
    expect(observers[0]?.disconnect).toHaveBeenCalled();
    bundle.ctx.store.set({ panel: 'none' });
    bundle.ctx.store.set({ panel: 'layers' });
    await settle();
    expect(root().querySelector('.lp')).toBeNull();
  });
});
