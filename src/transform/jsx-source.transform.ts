import { parse } from '@babel/parser';
import MagicString from 'magic-string';
import { SOURCE_ATTR } from '../shared';
import type { JsxSourceOptions, JsxSourceResult } from './jsx-source.types';

/** The few AST fields this transform reads; the parser's own types are not needed for that. */
interface AstNode {
  type: string;
  start?: number | null;
  loc?: { start: { line: number; column: number } } | null;
  [key: string]: unknown;
}

/** Elements the transform never marks: document-level and non-visual tags. */
const SKIPPED_TAGS: ReadonlySet<string> = new Set([
  'html',
  'head',
  'body',
  'title',
  'meta',
  'link',
  'script',
  'style',
  'noscript',
]);

/** Keys that hold positions or comments, never child nodes. */
const NON_CHILD_KEYS: ReadonlySet<string> = new Set([
  'type',
  'loc',
  'start',
  'end',
  'range',
  'extra',
  'comments',
  'leadingComments',
  'trailingComments',
  'innerComments',
  'errors',
  'tokens',
]);

function isNode(value: unknown): value is AstNode {
  return typeof value === 'object' && value !== null && typeof (value as AstNode).type === 'string';
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Name of a plain `<name>` tag, or null for members, namespaces and anything else. */
function plainTagName(opening: AstNode): string | null {
  const name = opening.name;
  if (!isNode(name) || name.type !== 'JSXIdentifier') return null;
  return typeof name.name === 'string' ? name.name : null;
}

function hasSourceAttribute(opening: AstNode): boolean {
  const attributes = opening.attributes;
  if (!Array.isArray(attributes)) return false;
  return attributes.some((attribute) => {
    if (!isNode(attribute) || attribute.type !== 'JSXAttribute') return false;
    const name = attribute.name;
    return isNode(name) && name.type === 'JSXIdentifier' && name.name === SOURCE_ATTR;
  });
}

/**
 * Adds SOURCE_ATTR="file:line:column" to host JSX elements.
 * Returns null when nothing changed or the file could not be parsed: the tool must never break a build.
 */
export function addJsxSource(code: string, options: JsxSourceOptions): JsxSourceResult | null {
  if (!code.includes('<')) return null;

  let program: unknown;
  try {
    program = parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
      errorRecovery: true,
    });
  } catch {
    return null;
  }
  if (!isNode(program)) return null;

  const magic = new MagicString(code);
  const file = escapeAttribute(options.file);
  let inserted = 0;

  const visit = (node: AstNode, insideSvg: boolean): void => {
    let childInsideSvg = insideSvg;

    if (node.type === 'JSXElement' && isNode(node.openingElement)) {
      const opening = node.openingElement;
      const tag = plainTagName(opening);
      if (tag !== null) {
        const nameEnd = (opening.name as AstNode).end;
        const position = (opening.loc ?? node.loc)?.start;
        const canMark =
          !insideSvg &&
          /^[a-z]/.test(tag) &&
          !SKIPPED_TAGS.has(tag) &&
          !hasSourceAttribute(opening) &&
          !opening.typeArguments &&
          !opening.typeParameters &&
          typeof nameEnd === 'number' &&
          position !== undefined;
        if (canMark && position) {
          magic.appendLeft(
            nameEnd as number,
            ` ${SOURCE_ATTR}="${file}:${position.line}:${position.column + 1}"`,
          );
          inserted += 1;
        }
        if (tag === 'svg') childInsideSvg = true;
      }
    }

    for (const key of Object.keys(node)) {
      if (NON_CHILD_KEYS.has(key)) continue;
      const value = node[key];
      if (Array.isArray(value)) {
        for (const item of value) if (isNode(item)) visit(item, childInsideSvg);
      } else if (isNode(value)) {
        visit(value, childInsideSvg);
      }
    }
  };

  try {
    visit(program, false);
    if (inserted === 0) return null;
    const map = magic.generateMap({
      source: options.file,
      includeContent: true,
      hires: 'boundary',
    });
    return {
      code: magic.toString(),
      map: {
        version: map.version,
        sources: map.sources,
        sourcesContent: map.sourcesContent,
        names: map.names,
        mappings: map.mappings,
        file: map.file,
      },
    };
  } catch {
    return null;
  }
}
