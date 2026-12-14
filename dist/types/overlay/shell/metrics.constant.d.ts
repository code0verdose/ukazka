/**
 * Sizes of the interface, px. The one place they are written: styles interpolate them and the code
 * that depends on the geometry (windowing of the tree, panel insets, window placement, pins, the
 * floating button) reads the same values, so a style and a calculation cannot drift apart.
 */
export declare const SIZES: {
    /** Floating button. */
    readonly fab: 56;
    /** Toolbar button, its icon and the icon stroke. */
    readonly toolButton: 44;
    readonly toolIcon: 22;
    readonly toolIconStroke: 1.75;
    readonly toolGap: 4;
    /** Icon of the floating button. */
    readonly fabIcon: 24;
    readonly toolPadding: 6;
    /** Icons that sit next to text. */
    readonly inlineIcon: 18;
    readonly inlineIconStroke: 1.5;
    /** Highlight chip: height and horizontal padding; its distance from the frame and the screen edge. */
    readonly chipHeight: 30;
    readonly chipPaddingX: 10;
    readonly chipGap: 8;
    readonly chipMargin: 8;
    /** Breadcrumb strip and one crumb's padding. */
    readonly crumbsHeight: 40;
    readonly crumbPaddingY: 6;
    readonly crumbPaddingX: 10;
    /** Layers panel. */
    readonly layersPanelWidth: 380;
    readonly panelHeadHeight: 52;
    readonly layerRowHeight: 32;
    readonly layerIndent: 18;
    readonly layerRowPaddingX: 12;
    /** Notes panel. */
    readonly notesPanelWidth: 420;
    readonly notesTabHeight: 42;
    readonly noteRowPaddingY: 14;
    readonly noteRowPaddingX: 18;
    /** Comment and conversation windows. */
    readonly windowWidth: 440;
    readonly windowPadding: 18;
    readonly fieldMinHeight: 104;
    /** Button in a window or a panel. */
    readonly buttonHeight: 38;
    readonly buttonPaddingX: 16;
    /** Pin, the shift of a pin that would cover another, and the number inside. */
    readonly pin: 30;
    readonly pinStep: 24;
    readonly pinIcon: 16;
    readonly pinFont: 13;
    /** Tooltip. */
    readonly tipPaddingY: 8;
    readonly tipPaddingX: 12;
    /** Close buttons: of a panel, of a window, and the icon in both. */
    readonly closePanel: 40;
    readonly closeWindow: 36;
    readonly closeIcon: 20;
    /** X-ray label: monospace glyph advance at `fontXray` and the label box height. */
    readonly xrayCharWidth: 7.3;
    readonly xrayLabelHeight: 18;
    /** Text sizes. */
    readonly fontBase: 15;
    readonly fontSmall: 14;
    readonly fontMono: 13.5;
    readonly fontXray: 12;
};
