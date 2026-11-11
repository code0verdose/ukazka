import type { Anchor } from '../../shared';
import { displayComponent } from '../anchor';

export interface AnchorSummary {
  /** Component name, or the label of the element when no component is known. */
  name: string;
  /** "src/card.tsx:12" when the build plugin left a source position. */
  place: string | null;
}

export function anchorSummary(anchor: Anchor): AnchorSummary {
  const source = anchor.source ?? anchor.sourceNearest;
  return {
    name: displayComponent(anchor.components ?? []) ?? anchor.path.at(-1) ?? anchor.tag,
    place: source ? `${source.file}:${source.line}` : null,
  };
}
