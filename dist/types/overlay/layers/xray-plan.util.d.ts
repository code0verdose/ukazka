import type { XrayCommand, XrayPlanItem, XrayPlanOptions } from './xray.types';
/**
 * Turns measured elements into drawing commands: the boxes (parents before children, so the faint
 * fills pile up with nesting depth), the hovered chain on top of them, then the labels. Pure.
 */
export declare function planXray(items: readonly XrayPlanItem[], { viewport, highlight }: XrayPlanOptions): XrayCommand[];
