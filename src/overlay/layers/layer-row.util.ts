import { elementLabel } from '../anchor';
import { componentLabel } from './component-label.util';
import { TEXT_PREVIEW_LENGTH } from './layers.constant';

export interface RowContent {
  tag: string;
  /** `#id` or `.class`, null when the element has neither. */
  name: string | null;
  /** Component the element roots, null for any other element. */
  component: string | null;
  /** Start of the text of a leaf. */
  text: string | null;
}

/** Start of the first non-blank text node directly inside the element; never reads a huge string whole. */
function textStart(element: Element): string | null {
  for (const node of element.childNodes) {
    if (node.nodeType !== 3) continue;
    const text = (node as Text).data
      .slice(0, TEXT_PREVIEW_LENGTH * 4)
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) continue;
    return text.length > TEXT_PREVIEW_LENGTH ? `${text.slice(0, TEXT_PREVIEW_LENGTH)}…` : text;
  }
  return null;
}

/** What a tree row says about an element. */
export function describeRow(element: Element, isLeaf: boolean): RowContent {
  const tag = element.localName;
  const name = elementLabel(element).slice(tag.length);
  return {
    tag,
    name: name || null,
    component: componentLabel(element),
    text: isLeaf ? textStart(element) : null,
  };
}
