import type { NotesTransport } from '../transport';
import type { IconName } from './icons.util';
export type OverlayMode = 'off' | 'inspect' | 'paused';
export type PanelName = 'none' | 'layers' | 'notes';
export interface OverlayState {
    mode: OverlayMode;
    /** Candidate under the cursor (or reached with the keyboard). */
    hovered: Element | null;
    /** Element the developer committed to with a click or Enter. */
    selected: Element | null;
    xray: boolean;
    panel: PanelName;
}
export type StoreListener<T> = (state: Readonly<T>, prev: Readonly<T>) => void;
export interface Store<T extends object> {
    get(): Readonly<T>;
    /** Shallow merge. Listeners run only when some value actually changed, in order. */
    set(patch: Partial<T>): void;
    subscribe(listener: StoreListener<T>): () => void;
}
export interface EventBus<E extends object> {
    on<K extends keyof E>(type: K, handler: (payload: E[K]) => void): () => void;
    emit<K extends keyof E>(type: K, payload: E[K]): void;
}
export interface Registry<T> {
    add(item: T): () => void;
    list(): readonly T[];
    subscribe(listener: () => void): () => void;
}
export interface OverlayEvents {
    /** The developer committed to an element (click or Enter in debug mode). */
    pick: {
        element: Element;
    };
}
export interface OverlayConfig {
    /** Any CSS color. */
    accent: string;
    /** For example "Alt+U"; matched by `event.code`, so the keyboard layout does not matter. */
    hotkey: string;
    /** Opacity of the toolbar, the panels and the strip at rest, 0.2 to 1; 1 turns the effect off. */
    idleOpacity: number;
}
/** Fixed stacking order of the containers, bottom to top. */
export type LayerName = 'canvas' | 'highlight' | 'pins' | 'panels' | 'popovers' | 'chrome';
export interface ToolbarButtonDef {
    id: string;
    label: string;
    icon: IconName;
    /** Icon while the button is pressed, when it differs (the accessible name stays the same). */
    pressedIcon?: IconName;
    /** Key shown in the tooltip, e.g. "X". */
    hint?: string;
    /** Ascending; the built-in buttons use 10, 20, ... 60. */
    order: number;
    pressed?(state: Readonly<OverlayState>): boolean;
    onClick(): void;
}
export interface KeyBinding {
    /** `KeyboardEvent.code`, e.g. "KeyX" or "ArrowUp". Plain keys only (no Ctrl, Meta or Alt). */
    code: string;
    /** Return `false` to leave the event alone (it was not for you). */
    run(event: KeyboardEvent): boolean | undefined;
    when?(state: Readonly<OverlayState>): boolean;
}
/** Return `true` when the Esc press was used up. Higher priority runs first. */
export type EscapeHandler = () => boolean;
export interface Size {
    width: number;
    height: number;
}
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}
export type Side = 'right' | 'bottom' | 'left' | 'top';
export interface Placement {
    x: number;
    y: number;
    side: Side | 'inside';
}
export interface PlaceOptions {
    /** Distance between the anchor and the popover. Default 8. */
    gap?: number;
    /** Minimal distance to the edge of the free area. Default 8. */
    margin?: number;
    /** Where to go when no preferred side fits. `best`: the roomiest side; `inside`: top-left corner of the anchor. */
    fallback?: 'best' | 'inside';
}
export interface OverlayContext {
    readonly host: HTMLElement;
    readonly root: ShadowRoot;
    /** Containers for floating elements; each fills the screen and lets clicks through. */
    readonly layers: Readonly<Record<LayerName, HTMLElement>>;
    readonly store: Store<OverlayState>;
    readonly events: EventBus<OverlayEvents>;
    readonly transport: NotesTransport;
    readonly config: Readonly<OverlayConfig>;
    readonly toolbar: Registry<ToolbarButtonDef>;
    readonly keys: Registry<KeyBinding>;
    /** Adds a stylesheet to the shadow root. */
    addStyles(css: string): void;
    /** Runs when the overlay is destroyed, in reverse order of registration. */
    onDestroy(cleanup: () => void): void;
    onEscape(handler: EscapeHandler, priority?: number): () => void;
    /** Count on the floating button and the notes button; the dot means something waits for review. */
    setBadge(count: number, hasReview: boolean): void;
    /**
     * Space reserved at a screen edge (a side panel, the breadcrumb strip); the floating toolbar and
     * the breadcrumbs keep out of it. Pass 0 to release.
     */
    setInset(side: 'left' | 'right' | 'bottom', px: number): void;
    isOverlayNode(node: Node | null): boolean;
    /** The part of the window left free by the reserved insets. */
    freeArea(): Box;
    /** `placePopover` inside the free area: the window minus the insets reserved with `setInset`. */
    place(anchor: Box, size: Size, prefer?: readonly Side[], options?: PlaceOptions): Placement;
}
export interface BootOptions {
    transport: NotesTransport;
    /** CSS color of the accent. */
    accent?: string;
    /** Toggle hotkey, default "Alt+U". */
    hotkey?: string;
    /** Opacity of the toolbar, the panels and the strip at rest; out of 0.2 to 1 means the default. */
    idleOpacity?: number;
}
export interface OverlayHandle {
    destroy(): void;
}
