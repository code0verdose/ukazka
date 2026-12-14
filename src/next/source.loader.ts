import { relative, sep } from 'node:path';
import { isSafeSourcePath } from '../shared';
import { addJsxSource, type JsxSourceResult } from '../transform';

interface LoaderContext {
  resourcePath: string;
  getOptions(): { root: string };
  callback(error: null, code: string, map?: JsxSourceResult['map']): void;
}

export function sourceLoader(this: LoaderContext, code: string): void {
  const file = relative(this.getOptions().root, this.resourcePath).split(sep).join('/');
  const result =
    isSafeSourcePath(file) &&
    !file.split('/').includes('node_modules') &&
    addJsxSource(code, { file });
  if (result) this.callback(null, result.code, result.map);
  else this.callback(null, code);
}
