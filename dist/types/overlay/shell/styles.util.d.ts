/** Adds CSS to a shadow root, as a constructed stylesheet when supported (works under strict CSP). */
export declare function appendStyles(root: ShadowRoot, css: string): void;
export declare function viewportSize(): {
    width: number;
    height: number;
};
