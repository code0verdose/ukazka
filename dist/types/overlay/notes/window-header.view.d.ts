import type { AnchorSummary } from './anchor-summary.util';
export interface HeaderOptions {
    summary: AnchorSummary;
    /** Short text before the chip, e.g. the note number. */
    title?: string;
    onClose(): void;
}
/** Top of a dialog: the anchor chip (component or element, file and line) and a close button. */
export declare function createWindowHeader(options: HeaderOptions): HTMLElement;
