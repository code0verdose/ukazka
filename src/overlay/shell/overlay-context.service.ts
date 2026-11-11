import { HOST_TAG } from '../../shared';
import { createEventBus } from './event-bus.util';
import { parseHotkey } from './hotkey.util';
import { parseIdleOpacity } from './idle-opacity.util';
import { createOverlayStore, createStore } from './overlay.store';
import type {
  BootOptions,
  EscapeHandler,
  KeyBinding,
  LayerName,
  OverlayContext,
  OverlayEvents,
  Store,
  ToolbarButtonDef,
} from './overlay-context.types';
import { placePopover } from './place-popover.util';
import { createRegistry } from './registry.util';
import { DEFAULT_ACCENT, DEFAULT_HOTKEY, LAYER_ORDER } from './shell.constant';
import { appendStyles, viewportSize } from './styles.util';
import { TOKENS_CSS } from './tokens.styles';

export interface BadgeState {
  count: number;
  review: boolean;
}

export interface ContextBundle {
  ctx: OverlayContext;
  /** Counter shown on the floating button; the dock view subscribes to it. */
  badge: Store<BadgeState>;
  /** Runs Esc handlers from the highest priority down; true when one used the press. */
  runEscape(): boolean;
  destroy(): void;
}

function validAccent(value: string | undefined): string {
  if (!value) return DEFAULT_ACCENT;
  // Without CSS.supports (very old engines, test doubles) the value is applied as given.
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return value;
  return CSS.supports('color', value) ? value : DEFAULT_ACCENT;
}

/** Builds the host, the shadow root, the layers and everything modules plug into. */
export function createOverlayContext(options: BootOptions): ContextBundle {
  const host = document.createElement(HOST_TAG);
  const root = host.attachShadow({ mode: 'open' });
  const cleanups: Array<() => void> = [];
  const escapes: Array<{ handler: EscapeHandler; priority: number }> = [];

  const hotkey = parseHotkey(options.hotkey ?? '') ? (options.hotkey as string) : DEFAULT_HOTKEY;
  const config = {
    accent: validAccent(options.accent),
    hotkey,
    idleOpacity: parseIdleOpacity(options.idleOpacity),
  };
  host.style.setProperty('--uk-accent', config.accent);
  host.style.setProperty('--uk-idle-opacity', String(config.idleOpacity));

  appendStyles(root, TOKENS_CSS);

  const layerEntries = LAYER_ORDER.map((name): [LayerName, HTMLElement] => {
    const layer = document.createElement('div');
    layer.className = 'layer';
    layer.dataset.layer = name;
    root.append(layer);
    return [name, layer];
  });
  const layers = Object.fromEntries(layerEntries) as Record<LayerName, HTMLElement>;

  const badge = createStore<BadgeState>({ count: 0, review: false });

  const insets = { left: 0, right: 0, bottom: 0 };

  const ctx: OverlayContext = {
    host,
    root,
    layers,
    store: createOverlayStore(),
    events: createEventBus<OverlayEvents>(),
    transport: options.transport,
    config,
    toolbar: createRegistry<ToolbarButtonDef>(),
    keys: createRegistry<KeyBinding>(),
    addStyles: (css) => appendStyles(root, css),
    onDestroy: (cleanup) => {
      cleanups.push(cleanup);
    },
    onEscape(handler, priority = 0) {
      const entry = { handler, priority };
      escapes.push(entry);
      escapes.sort((a, b) => b.priority - a.priority);
      return () => {
        const at = escapes.indexOf(entry);
        if (at !== -1) escapes.splice(at, 1);
      };
    },
    setBadge: (count, review) => badge.set({ count, review }),
    setInset(side, px) {
      insets[side] = px;
      host.style.setProperty(`--uk-inset-${side}`, `${px}px`);
    },
    isOverlayNode: (node) => node !== null && (node === host || node.getRootNode() === root),
    freeArea() {
      const view = viewportSize();
      return {
        x: insets.left,
        y: 0,
        width: Math.max(0, view.width - insets.left - insets.right),
        height: Math.max(0, view.height - insets.bottom),
      };
    },
    place(anchor, size, prefer, placeOptions) {
      return placePopover(anchor, size, ctx.freeArea(), prefer, placeOptions);
    },
  };

  // Leaving the mode clears everything the mode produced.
  cleanups.push(
    ctx.store.subscribe((state, prev) => {
      if (state.mode === 'off' && prev.mode !== 'off') {
        ctx.store.set({ hovered: null, selected: null, xray: false, panel: 'none' });
      }
    }),
  );

  document.documentElement.append(host);

  return {
    ctx,
    badge,
    runEscape: () => [...escapes].some((entry) => entry.handler()),
    destroy() {
      for (const cleanup of cleanups.splice(0).reverse()) {
        try {
          cleanup();
        } catch (error) {
          console.error('[ukazka] cleanup failed', error);
        }
      }
      host.remove();
    },
  };
}
