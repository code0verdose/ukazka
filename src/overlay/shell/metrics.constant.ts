/**
 * Sizes of the interface, px. The one place they are written: styles interpolate them and the code
 * that depends on the geometry (windowing of the tree, panel insets, window placement, pins, the
 * floating button) reads the same values, so a style and a calculation cannot drift apart.
 */
export const SIZES = {
  /** Floating button. */
  fab: 56,
  /** Toolbar button, its icon and the icon stroke. */
  toolButton: 44,
  toolIcon: 22,
  toolIconStroke: 1.75,
  toolGap: 4,
  /** Icon of the floating button. */
  fabIcon: 24,
  toolPadding: 6,
  /** Icons that sit next to text. */
  inlineIcon: 18,
  inlineIconStroke: 1.5,
  /** Highlight chip: height and horizontal padding; its distance from the frame and the screen edge. */
  chipHeight: 30,
  chipPaddingX: 10,
  chipGap: 8,
  chipMargin: 8,
  /** Breadcrumb strip and one crumb's padding. */
  crumbsHeight: 40,
  crumbPaddingY: 6,
  crumbPaddingX: 10,
  /** Layers panel. */
  layersPanelWidth: 380,
  panelHeadHeight: 52,
  layerRowHeight: 32,
  layerIndent: 18,
  layerRowPaddingX: 12,
  /** Notes panel. */
  notesPanelWidth: 420,
  notesTabHeight: 42,
  noteRowPaddingY: 14,
  noteRowPaddingX: 18,
  /** Comment and conversation windows. */
  windowWidth: 440,
  windowPadding: 18,
  fieldMinHeight: 104,
  /** Button in a window or a panel. */
  buttonHeight: 38,
  buttonPaddingX: 16,
  /** Pin, the shift of a pin that would cover another, and the number inside. */
  pin: 30,
  pinStep: 24,
  pinIcon: 16,
  pinFont: 13,
  /** Tooltip. */
  tipPaddingY: 8,
  tipPaddingX: 12,
  /** Close buttons: of a panel, of a window, and the icon in both. */
  closePanel: 40,
  closeWindow: 36,
  closeIcon: 20,
  /** X-ray label: monospace glyph advance at `fontXray` and the label box height. */
  xrayCharWidth: 7.3,
  xrayLabelHeight: 18,
  /** Text sizes. */
  fontBase: 15,
  fontSmall: 14,
  fontMono: 13.5,
  fontXray: 12,
} as const;
