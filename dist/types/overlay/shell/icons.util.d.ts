/**
 * 16px grid. Each icon is a list of path data strings. The drawings are centered in the field: the
 * center of their bounds sits on (8, 8), except the pointer arrow, whose center of mass does.
 */
export declare const ICON_PATHS: {
    readonly cursor: readonly ['M4.4 4.15 13.4 7.65 9.1 9.25 7.5 13.65z'];
    readonly xray: readonly ['M2 5V3a1 1 0 0 1 1-1h2', 'M11 2h2a1 1 0 0 1 1 1v2', 'M14 11v2a1 1 0 0 1-1 1h-2', 'M5 14H3a1 1 0 0 1-1-1v-2', 'M6 6h4v4H6z'];
    readonly layers: readonly ['M8 2 14 5.2 8 8.4 2 5.2z', 'M2 8.2l6 3.2 6-3.2', 'M2 11l6 3.2 6-3.2'];
    readonly note: readonly ['M2.5 3.25h11v7h-6l-3 2.5v-2.5h-2z'];
    readonly pause: readonly ['M5.5 3v10', 'M10.5 3v10'];
    readonly play: readonly ['M4 3l8 5-8 5z'];
    readonly close: readonly ['M3.5 3.5l9 9', 'M12.5 3.5l-9 9'];
    readonly copy: readonly ['M5.5 5.75h7v7.5h-7z', 'M3.5 10.75V2.75h7'];
    readonly check: readonly ['M3 8.5l3.2 3L13 4.5'];
    readonly grip: readonly ['M6 4h.01', 'M10 4h.01', 'M6 8h.01', 'M10 8h.01', 'M6 12h.01', 'M10 12h.01'];
};
export type IconName = keyof typeof ICON_PATHS;
export declare const ICON_NAMES: IconName[];
export interface IconOptions {
    /** Rendered size, px. */
    size?: number;
    stroke?: number;
}
/** The icon of a toolbar button. */
export declare const TOOL_ICON: Required<IconOptions>;
/** The icon of a close button of a panel or a window. */
export declare const CLOSE_ICON: Required<IconOptions>;
export declare function createIcon(name: IconName, options?: IconOptions): SVGSVGElement;
