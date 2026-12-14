/** Resolve the app's own compiler so its template syntax matches its build. */
export declare function addTemplateSource(code: string, id: string, file: string): {
    code: string;
    map: import("magic-string").SourceMap;
} | null;
