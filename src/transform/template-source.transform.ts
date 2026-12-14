import { createRequire } from 'node:module';
import MagicString from 'magic-string';
import type { AST } from 'svelte/compiler';
import { isSafeSourcePath, SOURCE_ATTR } from '../shared';

const skip = new Set([
  'html',
  'head',
  'body',
  'title',
  'meta',
  'link',
  'script',
  'style',
  'noscript',
  'template',
  'slot',
]);

/** Resolve the app's own compiler so its template syntax matches its build. */
export function addTemplateSource(code: string, id: string, file: string) {
  if (!isSafeSourcePath(file)) return null;
  const load = createRequire(id);
  const magic = new MagicString(code);
  function mark(tag: string, offset: number, line: number, column: number) {
    if (skip.has(tag) || !/^[a-z]/.test(tag) || !code.startsWith(`<${tag}`, offset)) return;
    magic.appendLeft(offset + 1 + tag.length, ` ${SOURCE_ATTR}="${file}:${line}:${column}"`);
  }
  try {
    if (file.endsWith('.vue')) {
      const compiler: typeof import('vue/compiler-sfc') = load('vue/compiler-sfc');
      const { descriptor, errors } = compiler.parse(code, { filename: id });
      const template = descriptor.template;
      if (
        errors.length ||
        !template?.ast ||
        template.src ||
        (template.lang && template.lang !== 'html')
      )
        return null;
      type Child = (typeof template.ast.children)[number];
      function vue(node: Child) {
        if (node.type !== 1) return;
        const { tag, loc, props } = node;
        if (
          node.tagType === 0 &&
          !props.some(
            (p) => p.name === SOURCE_ATTR || ('arg' in p && p.arg?.loc.source === SOURCE_ATTR),
          )
        )
          mark(tag, loc.start.offset, loc.start.line, loc.start.column);
        if (tag !== 'svg') node.children.forEach(vue);
      }
      template.ast.children.forEach(vue);
    } else {
      const compiler: typeof import('svelte/compiler') = load('svelte/compiler');
      const ast = compiler.parse(code, { modern: true });
      function svelte(value: unknown): void {
        if (!value || typeof value !== 'object') return;
        if (Array.isArray(value)) {
          value.forEach(svelte);
          return;
        }
        const node = value as Record<string, unknown>;
        if (node.type === 'RegularElement') {
          const el = value as AST.RegularElement;
          if (!el.attributes.some((a) => 'name' in a && a.name === SOURCE_ATTR))
            mark(el.name, el.start, el.name_loc.start.line, el.name_loc.start.column);
          if (el.name === 'svg') return;
        }
        for (const key of [
          'nodes',
          'fragment',
          'body',
          'fallback',
          'consequent',
          'alternate',
          'pending',
          'then',
          'catch',
        ])
          svelte(node[key]);
      }
      svelte(ast.fragment);
    }
    if (!magic.hasChanged()) return null;
    return {
      code: magic.toString(),
      map: magic.generateMap({ source: file, includeContent: true, hires: 'boundary' }),
    };
  } catch {
    // A missing compiler or a partial template during HMR must not break the application.
    return null;
  }
}
