import { SIZES } from '../shell/metrics.constant';

/** Height of one row of the layer tree, px. */
export const ROW_HEIGHT = SIZES.layerRowHeight;
export const PANEL_WIDTH = SIZES.layersPanelWidth;
/** Horizontal padding of a row, px; the nesting guides are measured from it. */
export const ROW_PADDING_X = SIZES.layerRowPaddingX;
/** Distance from the start of a level to the center of its twisty, px. */
export const TWISTY_CENTER = 6;
/** Rows rendered above and below the visible window, so a fast scroll does not show blanks. */
export const OVERSCAN_ROWS = 8;
/** Indentation of one nesting level in the tree, px. */
export const INDENT = SIZES.layerIndent;
/** Levels past this share one indentation, so deep trees stay readable in the panel. */
export const MAX_INDENT_LEVELS = 14;
/** Characters of a leaf's text shown in its row. */
export const TEXT_PREVIEW_LENGTH = 48;
/** Delay before the tree follows a change of the page DOM, ms. */
export const TREE_REFRESH_MS = 150;
export const PANEL_SLIDE_MS = 180;

/** Delay before the x-ray follows a change of the page DOM, ms (a floor; see the controller). */
export const XRAY_REFRESH_MS = 100;
/** Past this many elements the x-ray skips the ones smaller than `XRAY_TINY_SIZE`. */
export const XRAY_DENSE_COUNT = 4000;
export const XRAY_TINY_SIZE = 8;
/** Hard limit on how many elements the x-ray tracks; keeps a huge page from freezing it. */
export const XRAY_MAX_ITEMS = 12000;
/** Smallest block that gets a label. */
export const LABEL_MIN_WIDTH = 120;
export const LABEL_MIN_HEIGHT = 28;
/** Label metrics: monospace glyph width at the x-ray font size, label box height and horizontal padding, px. */
export const LABEL_CHAR_WIDTH = SIZES.xrayCharWidth;
export const LABEL_HEIGHT = SIZES.xrayLabelHeight;
export const LABEL_PADDING = 4;
export const LABEL_FONT_SIZE = SIZES.fontXray;
/** Fewer characters than this are not worth a label. */
export const LABEL_MIN_CHARS = 3;

/** Opacity of the x-ray layers; the accent itself comes from the overlay token. */
export const XRAY_ALPHA = {
  fill: 0.03,
  fillTarget: 0.1,
  stroke: 0.35,
  strokeChain: 0.7,
  strokeTarget: 1,
  label: 0.92,
} as const;

/** `KeyboardEvent.code` values the tree handles itself; exposed as `data-own-keys` on the tree. */
export const TREE_OWN_KEYS = 'ArrowUp ArrowDown ArrowLeft ArrowRight Home End Enter Space';
