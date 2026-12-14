import type { Box, OverlayContext } from '../shell/overlay-context.types';
export type CloseReason = 
/** Esc, or the close button. */
'dismiss'
/** The work of the window is finished. */
 | 'done'
/** Another window took the place. */
 | 'replaced'
/** The overlay or its mode went away. */
 | 'gone';
export interface WindowSpec {
    /** Accessible name of the dialog. */
    label: string;
    width: number;
    content: readonly HTMLElement[];
    /** Box of the thing the window points at, in viewport coordinates. Read every frame. */
    anchorRect(): Box;
    /** Runs once, after the window left the screen. */
    onClose(reason: CloseReason): void;
}
export interface FloatingWindow {
    readonly element: HTMLElement;
    /** The content changed size: measure again. */
    invalidate(): void;
    close(reason: CloseReason): void;
}
export interface WindowHost {
    open(spec: WindowSpec): FloatingWindow;
    current(): FloatingWindow | null;
    destroy(): void;
}
/**
 * Keeps one dialog on screen at a time, glued to its anchor while the page scrolls. It owns what
 * every dialog shares: role and name, keeping Tab inside, Esc, and giving focus back on close.
 */
export declare function createWindowHost(ctx: OverlayContext): WindowHost;
