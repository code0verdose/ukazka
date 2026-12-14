import { type JsxSourceResult } from '../transform';
interface LoaderContext {
    resourcePath: string;
    getOptions(): {
        root: string;
    };
    callback(error: null, code: string, map?: JsxSourceResult['map']): void;
}
export declare function sourceLoader(this: LoaderContext, code: string): void;
export {};
