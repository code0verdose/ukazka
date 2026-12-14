/** Height of one row of the layer tree, px. */
export declare const ROW_HEIGHT: 32;
export declare const PANEL_WIDTH: 380;
/** Horizontal padding of a row, px; the nesting guides are measured from it. */
export declare const ROW_PADDING_X: 12;
/** Distance from the start of a level to the center of its twisty, px. */
export declare const TWISTY_CENTER = 6;
/** Rows rendered above and below the visible window, so a fast scroll does not show blanks. */
export declare const OVERSCAN_ROWS = 8;
/** Indentation of one nesting level in the tree, px. */
export declare const INDENT: 18;
/** Levels past this share one indentation, so deep trees stay readable in the panel. */
export declare const MAX_INDENT_LEVELS = 14;
/** Characters of a leaf's text shown in its row. */
export declare const TEXT_PREVIEW_LENGTH = 48;
/** Delay before the tree follows a change of the page DOM, ms. */
export declare const TREE_REFRESH_MS = 150;
export declare const PANEL_SLIDE_MS = 180;
/** Delay before the x-ray follows a change of the page DOM, ms (a floor; see the controller). */
export declare const XRAY_REFRESH_MS = 100;
/** Past this many elements the x-ray skips the ones smaller than `XRAY_TINY_SIZE`. */
export declare const XRAY_DENSE_COUNT = 4000;
export declare const XRAY_TINY_SIZE = 8;
/** Hard limit on how many elements the x-ray tracks; keeps a huge page from freezing it. */
export declare const XRAY_MAX_ITEMS = 12000;
/** Smallest block that gets a label. */
export declare const LABEL_MIN_WIDTH = 120;
export declare const LABEL_MIN_HEIGHT = 28;
/** Label metrics: monospace glyph width at the x-ray font size, label box height and horizontal padding, px. */
export declare const LABEL_CHAR_WIDTH: 7.3;
export declare const LABEL_HEIGHT: 18;
export declare const LABEL_PADDING = 4;
export declare const LABEL_FONT_SIZE: 12;
/** Fewer characters than this are not worth a label. */
export declare const LABEL_MIN_CHARS = 3;
/** Opacity of the x-ray layers; the accent itself comes from the overlay token. */
export declare const XRAY_ALPHA: {
    readonly fill: 0.03;
    readonly fillTarget: 0.1;
    readonly stroke: 0.35;
    readonly strokeChain: 0.7;
    readonly strokeTarget: 1;
    readonly label: 0.92;
};
/** `KeyboardEvent.code` values the tree handles itself; exposed as `data-own-keys` on the tree. */
export declare const TREE_OWN_KEYS = "ArrowUp ArrowDown ArrowLeft ArrowRight Home End Enter Space";
