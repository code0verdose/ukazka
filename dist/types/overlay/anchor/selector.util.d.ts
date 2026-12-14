/**
 * Short CSS selector that matches only `element`. Prefers a stable id, then tag and stable classes,
 * adds `:nth-of-type` for indistinguishable siblings and climbs ancestors until the result is unique.
 * Falls back to a full `:nth-child` path. The overlay's own elements are never counted.
 */
export declare function buildSelector(element: Element): string;
