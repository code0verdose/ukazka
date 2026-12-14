import type { XrayCommand } from './xray.types';
export interface XrayColors {
    accent: string;
    background: string;
    text: string;
    mono: string;
}
export interface XrayView {
    /** Sets the canvas bitmap size for the viewport and pixel density; clears it when they change. */
    resize(width: number, height: number, density: number): void;
    draw(commands: readonly XrayCommand[]): void;
    destroy(): void;
}
/**
 * One full-screen canvas. Fills are drawn one by one because they must pile up where boxes are
 * nested; outlines are batched into one path per brightness.
 */
export declare function createXrayView(layer: HTMLElement, colors: XrayColors): XrayView;
