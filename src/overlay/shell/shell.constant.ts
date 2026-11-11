import { HOST_TAG } from '../../shared';
import type { LayerName } from './overlay-context.types';

/** Bottom to top. */
export const LAYER_ORDER: readonly LayerName[] = [
  'canvas',
  'highlight',
  'pins',
  'panels',
  'popovers',
  'chrome',
];

export const DOCK_CORNER_STORAGE_KEY = 'ukazka:dock-corner';

/** What the agent command line is called in the coding agent. */
export const AGENT_COMMAND = '/ukazka';

export const DEFAULT_ACCENT = '#3d7bff';
export const DEFAULT_HOTKEY = 'Alt+U';

/** Opacity of the toolbar, the panels and the strip while nobody uses them; the allowed range. */
export const DEFAULT_IDLE_OPACITY = 0.5;
export const MIN_IDLE_OPACITY = 0.2;
export const MAX_IDLE_OPACITY = 1;
/** Fade between resting and solid, ms. */
export const IDLE_FADE_MS = 160;

/** Distance of the floating button from the screen edge. */
export const DOCK_MARGIN = 16;

/** Pointer movement before a press on the floating button turns into a drag. */
export const DRAG_THRESHOLD = 4;

/** Duration of the snap-to-corner move, ms. */
export const SNAP_DURATION = 140;

/** Marks that an overlay is already running on this window. */
export const BOOT_FLAG = Symbol.for('ukazka.overlay.booted');

/** Tags that are never worth pointing at: page plumbing and the overlay's own host. */
export const SERVICE_TAGS: ReadonlySet<string> = new Set([
  'script',
  'style',
  'link',
  'meta',
  'head',
  'title',
  'base',
  'noscript',
  'template',
  'source',
  'track',
  'param',
  'area',
  HOST_TAG,
]);
