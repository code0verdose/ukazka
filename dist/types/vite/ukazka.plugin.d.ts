import type { Plugin } from 'vite';
export interface UkazkaViteOptions {
    /** Only mark sources. Use with standalone HTTP in SSR frameworks. */
    sourceOnly?: boolean;
    /** Project root. Defaults to the nearest directory with `.git` above the Vite root. */
    root?: string;
    /** Accent color of the overlay, any CSS color. */
    accent?: string;
    /** Hotkey that toggles the overlay, e.g. "Alt+U". */
    hotkey?: string;
    /**
     * Opacity of the dock, breadcrumbs and panels while nothing hovers or focuses them,
     * from 0.2 to 1. Defaults to 0.5; 1 keeps them solid.
     */
    idleOpacity?: number;
    /**
     * Origins besides the dev server's own that may write notes, e.g. "https://app.localhost:8443"
     * when a local HTTPS proxy sits in front of Vite. Default: none.
     */
    allowedOrigins?: string[];
    /** Path to the overlay bundle. Defaults to "overlay.js" next to the plugin. */
    overlayFile?: string;
}
/**
 * Vite plugin, active on the dev server only: marks JSX elements with their source location,
 * mounts the request handler and injects the overlay script.
 * Uses only hooks that exist in Vite 5 to 8; the module filter lives in the handler body.
 */
export declare function ukazka(options?: UkazkaViteOptions): Plugin;
