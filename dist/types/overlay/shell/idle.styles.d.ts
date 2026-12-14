/**
 * Resting translucency of one element: it dims to `--uk-idle-opacity` and turns solid under the
 * pointer, with keyboard focus inside (`:focus-visible`, so a mouse click that leaves focus on a
 * button does not keep it solid) and while it is dragged. The element adds `opacity` to its own
 * `transition`; under `prefers-reduced-motion` the global rule makes it instant.
 */
export declare function idleCss(selector: string): string;
