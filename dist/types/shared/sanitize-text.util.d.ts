export interface SanitizeOptions {
    /** Keep "\n" (message text). Everything else unsafe is removed either way. */
    multiline?: boolean;
}
/** Removes everything that can forge or restyle terminal output. Pure. */
export declare function sanitizeText(value: string, options?: SanitizeOptions): string;
/** True when a single-line value holds anything `sanitizeText` would remove. */
export declare function hasControlChars(value: string): boolean;
