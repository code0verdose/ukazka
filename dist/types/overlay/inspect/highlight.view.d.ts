import type { Box, Size } from '../shell/overlay-context.types';
import { type BoxMetrics } from './box-metrics.util';
export interface ChipContent {
    /** `tag.class` */
    label: string;
    component: string | null;
    /** "320 × 48" */
    size: string;
}
export interface HoverFrame {
    rect: Box;
    metrics: BoxMetrics;
    parent: Box | null;
    chip: ChipContent;
}
export interface HighlightFrame {
    hover: HoverFrame | null;
    selected: Box | null;
    /** The target changed: glide to the new place. Otherwise geometry is applied at once. */
    animate: boolean;
    /**
     * Where the chip goes, given its size; null hides it (the element is wholly outside the free
     * area). Called after the chip text is up to date.
     */
    placeChip(size: Size): {
        x: number;
        y: number;
    } | null;
}
export interface HighlightView {
    render(frame: HighlightFrame): void;
}
/**
 * Draws the hover highlight (parent outline, margin hatching, frame, padding fill, chip) and the
 * solid frame of the selected element. Writes only values that changed.
 */
export declare function createHighlightView(container: HTMLElement): HighlightView;
