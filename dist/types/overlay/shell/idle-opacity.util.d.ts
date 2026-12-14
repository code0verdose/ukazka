/**
 * The resting opacity from a `data-idle-opacity` attribute or an option. A number from 0.2 to 1;
 * anything else (missing, empty, text, out of range) means the default.
 */
export declare function parseIdleOpacity(raw: string | number | undefined): number;
