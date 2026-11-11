import { SOURCE_ATTR, type SourceLoc } from '../../shared';
import { isOverlayElement } from './overlay-element.util';

const ASTRO_FILE_ATTR = 'data-astro-source-file';
const ASTRO_LOC_ATTR = 'data-astro-source-loc';
const SOURCE_SELECTOR = `[${SOURCE_ATTR}],[${ASTRO_FILE_ATTR}]`;
const POSITIVE_INT = /^[1-9]\d*$/;

/** Parses "line:column" at the end of `value`; the rest is the path, which may itself contain colons. */
function parseLocation(value: string): SourceLoc | null {
  const second = value.lastIndexOf(':');
  const first = value.lastIndexOf(':', second - 1);
  if (second < 1 || first < 1) return null;
  const file = value.slice(0, first);
  const line = value.slice(first + 1, second);
  const column = value.slice(second + 1);
  if (!POSITIVE_INT.test(line) || !POSITIVE_INT.test(column)) return null;
  return { file, line: Number(line), column: Number(column) };
}

function parseAstro(file: string | null, loc: string | null): SourceLoc | null {
  if (!file || !loc) return null;
  const parsed = parseLocation(`${file}:${loc}`);
  return parsed && parsed.file === file ? parsed : null;
}

/** Source location from the element's own attribute (build plugin or Astro dev mode), if it has one. */
export function readSource(element: Element): SourceLoc | null {
  const own = element.getAttribute(SOURCE_ATTR);
  if (own !== null) return parseLocation(own);
  return parseAstro(element.getAttribute(ASTRO_FILE_ATTR), element.getAttribute(ASTRO_LOC_ATTR));
}

/** Source of the closest ancestor that has one, with the number of steps up to it. */
export function findNearestSource(element: Element): (SourceLoc & { distance: number }) | null {
  let distance = 1;
  for (let node = element.parentElement; node; node = node.parentElement, distance++) {
    const source = readSource(node);
    if (source) return { ...source, distance };
  }
  return null;
}

/** All page elements whose own source equals `source`, in document order. */
export function findSourceElements(root: ParentNode, source: SourceLoc): Element[] {
  return Array.from(root.querySelectorAll(SOURCE_SELECTOR)).filter((candidate) => {
    const found = readSource(candidate);
    return (
      found !== null &&
      found.file === source.file &&
      found.line === source.line &&
      found.column === source.column &&
      !isOverlayElement(candidate)
    );
  });
}

/** Zero-based position among elements sharing the source (list rows); undefined when the source is unique. */
export function sourceIndexOf(element: Element): number | undefined {
  const source = readSource(element);
  if (!source) return undefined;
  const same = findSourceElements(element.getRootNode() as ParentNode, source);
  return same.length > 1 ? same.indexOf(element) : undefined;
}
