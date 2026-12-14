/** What the planner needs to know about one measured element. */
export interface XrayPlanItem {
    /** Nesting level among the drawn elements. */
    depth: number;
    /** Index of the nearest drawn ancestor, -1 for none. Always smaller than the item's own index. */
    parent: number;
    /** Index of the drawn ancestor whose overflow clips this element, -1 for none. */
    clipParent: number;
    /** Text for the label when the block is large enough, otherwise null. */
    label: string | null;
    /** Current rectangle in viewport coordinates. */
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface XrayPlanOptions {
    viewport: {
        width: number;
        height: number;
    };
    /** Index of the hovered item, -1 for none. It and its ancestors are drawn brighter. */
    highlight: number;
}
/** 0: ordinary, 1: ancestor of the hovered element, 2: the hovered element. */
export type Emphasis = 0 | 1 | 2;
export interface XrayBoxCommand {
    kind: 'box';
    x: number;
    y: number;
    width: number;
    height: number;
    depth: number;
    emphasis: Emphasis;
}
export interface XrayLabelCommand {
    kind: 'label';
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
}
export type XrayCommand = XrayBoxCommand | XrayLabelCommand;
/** How an item moves when the page scrolls. */
export type ScrollMode = 'page' | 'fixed' | 'live';
/** A measured element of the page; the geometry is mutable because it is refreshed every frame. */
export interface XrayItem extends XrayPlanItem {
    element: Element;
    /** `page` follows the document scroll, `fixed` stays put, `live` (sticky) is measured each frame. */
    mode: ScrollMode;
    /** Rectangle and scroll position at the last measurement. */
    baseX: number;
    baseY: number;
    scrollX: number;
    scrollY: number;
}
export interface XrayScene {
    items: XrayItem[];
    indexOf: Map<Element, number>;
    /** Indexes of items that must be measured every frame. */
    live: number[];
}
