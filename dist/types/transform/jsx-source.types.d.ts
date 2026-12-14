export interface JsxSourceOptions {
    /** File path relative to the project root, with forward slashes. Becomes the attribute value. */
    file: string;
}
export interface JsxSourceResult {
    code: string;
    /** Source map of the insertion, in the shape bundler transform hooks accept. */
    map: {
        version: number;
        sources: string[];
        sourcesContent?: (string | null)[];
        names: string[];
        mappings: string;
        file?: string;
    };
}
