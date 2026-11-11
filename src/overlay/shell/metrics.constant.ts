/**
 * Sizes of the interface, px. The one place they are written: styles interpolate them and the code
 * that depends on the geometry (windowing of the tree, panel insets, window placement, pins, the
 * floating button) reads the same values, so a style and a calculation cannot drift apart.
 */
export const SIZES = {
  /** Floating button. */
  fab: 48,
  /** Toolbar button, its icon and the icon stroke. */
  toolButton: 36,
  toolIcon: 18,
  toolIconStroke: 1.6,
  toolGap: 4,
  /** Icon of the floating button. */
  fabIcon: 20,
  toolPadding: 6,
  /** Icons that sit next to text. */
  inlineIcon: 16,
  inlineIconStroke: 1.5,
  /** Highlight chip: height and horizontal padding; its distance from the frame and the screen edge. */
  chipHeight: 26,
  chipPaddingX: 8,
  chipGap: 8,
  chipMargin: 8,
  /** Breadcrumb strip and one crumb's padding. */
  crumbsHeight: 34,
  crumbPaddingY: 4,
  crumbPaddingX: 8,
  /** Layers panel. */
  layersPanelWidth: 340,
  panelHeadHeight: 48,
  layerRowHeight: 28,
  layerIndent: 16,
  layerRowPaddingX: 12,
  /** Notes panel. */
  notesPanelWidth: 380,
  notesTabHeight: 38,
  noteRowPaddingY: 12,
  noteRowPaddingX: 16,
  /** Comment and conversation windows. */
  windowWidth: 400,
  windowPadding: 16,
  fieldMinHeight: 96,
  /** Button in a window or a panel. */
  buttonHeight: 34,
  buttonPaddingX: 14,
  /** Pin, the shift of a pin that would cover another, and the number inside. */
  pin: 26,
  pinStep: 20,
  pinIcon: 14,
  pinFont: 12,
  /** Tooltip. */
  tipPaddingY: 6,
  tipPaddingX: 10,
  /** Text sizes. */
  fontBase: 14,
  fontSmall: 13,
  fontMono: 12.5,
  fontXray: 11,
} as const;
