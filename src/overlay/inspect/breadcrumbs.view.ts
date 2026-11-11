import { elementLabel } from '../anchor';
import { h } from '../shell/dom.util';
import type { OverlayContext } from '../shell/overlay-context.types';
import { componentRootName } from './component-name.util';
import { collapseChain, nextChain } from './crumbs.util';
import { INSPECT_STRINGS } from './inspect.strings.constant';
import { CRUMBS_HEIGHT } from './inspect.styles';
import { commitPick } from './pick.util';

/** Crumbs that fit before the middle is folded. */
const MAX_VISIBLE = 8;

/**
 * Strip at the bottom of the screen: ancestors of the hovered or selected element. Hovering a crumb
 * previews its element, clicking selects it. The chain keeps the deeper crumbs the developer walked
 * up from, so going back down stays one click.
 */
export function mountBreadcrumbs(ctx: OverlayContext): void {
  const { store } = ctx;
  const list = h('ol');
  const nav = h('nav', { class: 'crumbs', 'data-empty': '' }, [list]);
  nav.setAttribute('aria-label', INSPECT_STRINGS.crumbsLabel);
  ctx.layers.chrome.append(nav);

  let chain: Element[] = [];
  let index = -1;
  let rendered: { chain: Element[]; index: number } | null = null;
  let overBar = false;
  let restore: Element | null = null;

  function crumb(element: Element, at: number): HTMLElement {
    const component = componentRootName(element);
    const button = h('button', { class: 'crumb', type: 'button' }, [
      h('span', { class: 'uk-mono' }, [elementLabel(element)]),
      component ? h('span', { class: 'hl-comp' }, [component]) : null,
    ]);
    if (at === index) button.setAttribute('aria-current', 'true');
    if (at > index) button.setAttribute('data-deeper', '');
    button.addEventListener('pointerenter', () => store.set({ hovered: element }));
    button.addEventListener('focus', () => store.set({ hovered: element }));
    button.addEventListener('click', () => {
      restore = element;
      commitPick(ctx, element);
    });
    return button;
  }

  function render(): void {
    if (rendered?.chain === chain && rendered.index === index) return;
    rendered = { chain, index };
    const items = collapseChain(chain.length, index, MAX_VISIBLE).map((slot) => {
      if (slot === 'gap') return h('li', { class: 'gap', 'aria-hidden': 'true' }, ['…']);
      const element = chain[slot];
      return h('li', {}, [element ? crumb(element, slot) : null]);
    });
    list.replaceChildren(...items);
  }

  function update(): void {
    const { mode, hovered, selected } = store.get();
    const target = mode === 'off' ? null : (hovered ?? selected);
    ctx.setInset('bottom', mode === 'off' ? 0 : CRUMBS_HEIGHT);
    if (!target) {
      chain = [];
      index = -1;
      nav.setAttribute('data-empty', '');
      return;
    }
    // While the pointer is over the strip its own preview must not rebuild it under the cursor.
    if (overBar && chain.length > 0) return;
    ({ chain, index } = nextChain(chain, target));
    nav.removeAttribute('data-empty');
    render();
  }

  nav.addEventListener('pointerenter', () => {
    overBar = true;
    restore = store.get().hovered ?? store.get().selected;
  });
  nav.addEventListener('pointerleave', () => {
    overBar = false;
    if (restore && store.get().mode !== 'off') store.set({ hovered: restore });
    update();
  });

  const stop = store.subscribe(update);
  update();
  ctx.onDestroy(() => {
    stop();
    ctx.setInset('bottom', 0);
  });
}
