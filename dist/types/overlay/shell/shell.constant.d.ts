import type { LayerName } from './overlay-context.types';
/** Bottom to top. */
export declare const LAYER_ORDER: readonly LayerName[];
export declare const DOCK_CORNER_STORAGE_KEY = "ukazka:dock-corner";
/** What the agent command line is called in the coding agent. */
export declare const AGENT_COMMAND = "/ukazka";
export declare const DEFAULT_ACCENT = "#3d7bff";
export declare const DEFAULT_HOTKEY = "Alt+U";
/** Opacity of the toolbar, the panels and the strip while nobody uses them; the allowed range. */
export declare const DEFAULT_IDLE_OPACITY = 0.5;
export declare const MIN_IDLE_OPACITY = 0.2;
export declare const MAX_IDLE_OPACITY = 1;
/** Fade between resting and solid, ms. */
export declare const IDLE_FADE_MS = 160;
/** Distance of the floating button from the screen edge. */
export declare const DOCK_MARGIN = 16;
/** Pointer movement before a press on the floating button turns into a drag. */
export declare const DRAG_THRESHOLD = 4;
/** Duration of the snap-to-corner move, ms. */
export declare const SNAP_DURATION = 140;
/** Marks that an overlay is already running on this window. */
export declare const BOOT_FLAG: unique symbol;
/** Tags that are never worth pointing at: page plumbing and the overlay's own host. */
export declare const SERVICE_TAGS: ReadonlySet<string>;
