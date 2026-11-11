import { DOCK_CSS } from './dock.styles';
import { attachDrag } from './dock-drag.controller';
import { type Corner, readCorner, writeCorner } from './dock-position.util';
import { h } from './dom.util';
import { formatHotkey } from './hotkey.util';
import { createIcon, type IconName, TOOL_ICON } from './icons.util';
import { SIZES } from './metrics.constant';
import type { ContextBundle } from './overlay-context.service';
import type { OverlayState, Side, ToolbarButtonDef } from './overlay-context.types';
import { AGENT_COMMAND } from './shell.constant';
import { SHELL_STRINGS } from './shell.strings.constant';

const COPIED_FEEDBACK_MS = 1500;

interface BadgeView {
  badge: HTMLElement;
  dot: HTMLElement;
}

function createBadge(): BadgeView {
  return {
    badge: h('span', { class: 'badge', hidden: '' }),
    dot: h('span', { class: 'dot', hidden: '' }),
  };
}

function paintBadge(view: BadgeView, count: number, review: boolean): void {
  view.badge.hidden = count === 0;
  view.badge.textContent = count > 99 ? '99+' : String(count);
  view.dot.hidden = !review;
}

interface Entry {
  def: ToolbarButtonDef;
  button: HTMLButtonElement;
  iconSlot: HTMLElement;
  badge: BadgeView | null;
}

/** The floating button, its toolbar form, drag-to-corner, tooltips and the badge. */
export function mountDock(bundle: ContextBundle): void {
  const { ctx, badge: badgeStore } = bundle;
  const { store, layers } = ctx;
  const toggleHint = formatHotkey(ctx.config.hotkey);

  ctx.addStyles(DOCK_CSS);

  const fabBadge = createBadge();
  const fabIcon = h('span', { class: 'fab-icon uk-icon-slot' }, [
    createIcon('cursor', { ...TOOL_ICON, size: SIZES.fabIcon }),
  ]);
  const fab = h('button', { class: 'fab', type: 'button', 'aria-keyshortcuts': toggleHint }, [
    fabIcon,
    fabBadge.badge,
    fabBadge.dot,
  ]);

  const grip = h('div', { class: 'grip', 'aria-hidden': 'true' }, [createIcon('grip', TOOL_ICON)]);
  const buttons = h('div', { class: 'buttons' });
  const copyIcon = h('span', { class: 'uk-icon-slot' }, [createIcon('copy', TOOL_ICON)]);
  const copy = h('button', { class: 'uk-iconbtn', type: 'button', 'data-id': 'copy' }, [copyIcon]);
  const close = h(
    'button',
    { class: 'uk-iconbtn', type: 'button', 'data-id': 'close', 'aria-keyshortcuts': toggleHint },
    [createIcon('close', TOOL_ICON)],
  );
  const bar = h('div', { class: 'bar', role: 'group', hidden: '' }, [
    grip,
    buttons,
    h('span', { class: 'sep', 'aria-hidden': 'true' }),
    copy,
    close,
  ]);
  bar.setAttribute('aria-label', SHELL_STRINGS.toolbarGroup);

  const corner: Corner = readCorner();
  const dock = h('div', { class: 'dock', 'data-corner': corner, 'data-open': 'false' }, [fab, bar]);
  const tip = h('div', { class: 'uk-tip', hidden: '', 'aria-hidden': 'true' });
  const live = h('div', { class: 'uk-sr', role: 'status', 'aria-live': 'polite' });
  layers.chrome.append(dock, tip, live);

  function setName(button: HTMLElement, label: string): void {
    button.setAttribute('aria-label', label);
    button.dataset.tip = label;
  }

  setName(close, SHELL_STRINGS.disable);
  setName(copy, SHELL_STRINGS.copyCommand);
  close.dataset.hint = toggleHint;
  fab.dataset.hint = toggleHint;

  // --- tooltip ---------------------------------------------------------------------------------
  function showTip(button: HTMLElement): void {
    const label = button.dataset.tip;
    if (!label || dock.hasAttribute('data-dragging')) return;
    tip.replaceChildren(h('span', {}, [label]));
    if (button.dataset.hint) tip.append(h('kbd', { class: 'uk-kbd' }, [button.dataset.hint]));
    tip.hidden = false;
    const size = { width: tip.offsetWidth, height: tip.offsetHeight };
    const atBottom = dock.getAttribute('data-corner')?.startsWith('b') ?? true;
    const prefer: Side[] = atBottom ? ['top', 'left', 'right'] : ['bottom', 'left', 'right'];
    const { x, y } = ctx.place(button.getBoundingClientRect(), size, prefer);
    tip.style.transform = `translate(${x}px, ${y}px)`;
  }

  function hideTip(): void {
    tip.hidden = true;
  }

  function bindTip(button: HTMLElement): void {
    button.addEventListener('pointerenter', () => showTip(button));
    button.addEventListener('pointerleave', hideTip);
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) showTip(button);
    });
    button.addEventListener('blur', hideTip);
    button.addEventListener('click', hideTip);
  }

  for (const button of [fab, copy, close]) bindTip(button);

  // --- toolbar buttons -------------------------------------------------------------------------
  let entries: Entry[] = [];

  function renderButtons(): void {
    const defs = [...ctx.toolbar.list()].sort((a, b) => a.order - b.order);
    entries = defs.map((def) => {
      const iconSlot = h('span', { class: 'uk-icon-slot' }, [createIcon(def.icon, TOOL_ICON)]);
      const badge = def.id === 'notes' ? createBadge() : null;
      const button = h('button', { class: 'uk-iconbtn', type: 'button', 'data-id': def.id }, [
        iconSlot,
        badge?.badge,
        badge?.dot,
      ]);
      setName(button, def.label);
      if (def.hint) {
        button.dataset.hint = def.hint;
        button.setAttribute('aria-keyshortcuts', def.hint);
      }
      button.addEventListener('click', def.onClick);
      bindTip(button);
      return { def, button, iconSlot, badge };
    });
    buttons.replaceChildren(...entries.map((entry) => entry.button));
    const { count, review } = badgeStore.get();
    for (const entry of entries) if (entry.badge) paintBadge(entry.badge, count, review);
    paint(store.get());
  }

  function setIcon(slot: HTMLElement, name: IconName): void {
    slot.replaceChildren(createIcon(name, TOOL_ICON));
  }

  function paint(state: Readonly<OverlayState>): void {
    for (const entry of entries) {
      const { def, button } = entry;
      if (!def.pressed) continue;
      const on = def.pressed(state);
      if (button.getAttribute('aria-pressed') !== String(on)) {
        button.setAttribute('aria-pressed', String(on));
        if (def.pressedIcon) setIcon(entry.iconSlot, on ? def.pressedIcon : def.icon);
      }
    }
  }

  function paintOpen(state: Readonly<OverlayState>): void {
    const open = state.mode !== 'off';
    dock.setAttribute('data-open', String(open));
    fab.hidden = open;
    bar.hidden = !open;
    hideTip();
  }

  // Keeps keyboard focus on the control that replaced the one the user just used.
  function followFocus(open: boolean): void {
    const active = ctx.root.activeElement;
    if (open && active === fab) {
      (buttons.querySelector('button') ?? close).focus();
    } else if (!open && active && bar.contains(active)) {
      fab.focus();
    }
  }

  const stopStore = store.subscribe((state, prev) => {
    const wasOpen = prev.mode !== 'off';
    paintOpen(state);
    paint(state);
    if (wasOpen !== (state.mode !== 'off')) followFocus(state.mode !== 'off');
  });
  const stopRegistry = ctx.toolbar.subscribe(renderButtons);
  const stopBadge = badgeStore.subscribe(({ count, review }) => {
    paintBadge(fabBadge, count, review);
    for (const entry of entries) if (entry.badge) paintBadge(entry.badge, count, review);
    const parts: string[] = [SHELL_STRINGS.enable];
    if (count > 0) parts.push(SHELL_STRINGS.noteCount(count));
    if (review) parts.push(SHELL_STRINGS.reviewWaiting);
    setName(fab, parts.join('. '));
  });

  setName(fab, SHELL_STRINGS.enable);
  fab.addEventListener('click', () => store.set({ mode: 'inspect' }));
  close.addEventListener('click', () => store.set({ mode: 'off' }));

  // --- copy command ----------------------------------------------------------------------------
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  function announce(text: string): void {
    live.textContent = '';
    live.textContent = text;
  }

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(AGENT_COMMAND);
    } catch {
      announce(SHELL_STRINGS.copyFailed);
      return;
    }
    announce(SHELL_STRINGS.copied);
    setIcon(copyIcon, 'check');
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => setIcon(copyIcon, 'copy'), COPIED_FEEDBACK_MS);
  });

  // --- drag ------------------------------------------------------------------------------------
  const stopDrags = [fab, grip].map((handle) =>
    attachDrag({ handle, dock, onDrop: (next) => writeCorner(next) }),
  );

  renderButtons();
  paintOpen(store.get());

  ctx.onDestroy(() => {
    stopStore();
    stopRegistry();
    stopBadge();
    for (const stop of stopDrags) stop();
    clearTimeout(copiedTimer);
  });
}
