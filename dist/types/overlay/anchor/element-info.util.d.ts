/** Cuts `value` to `max` characters, ending with an ellipsis when something was removed. */
export declare function truncate(value: string, max: number): string;
/** Trimmed text content with collapsed whitespace, capped by LIMITS.anchorTextChars. */
export declare function elementText(element: Element): string;
/** Accessible label: aria-label, alt or title, whichever is set first. */
export declare function accessibleLabel(element: Element): string | undefined;
/** Meaningful non-empty attributes, long values trimmed. */
export declare function meaningfulAttrs(element: Element): Record<string, string>;
