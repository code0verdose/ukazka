export interface WindowInput {
  scrollTop: number;
  viewportHeight: number;
  count: number;
  rowHeight: number;
  /** Spare rows rendered on each side of the viewport. */
  overscan: number;
}

/** Range of row indexes to render, `end` exclusive. */
export function visibleWindow(input: WindowInput): { start: number; end: number } {
  const { scrollTop, viewportHeight, count, rowHeight, overscan } = input;
  const first = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const last = Math.ceil((Math.max(0, scrollTop) + viewportHeight) / rowHeight);
  const start = Math.min(count, Math.max(0, first - overscan));
  const end = Math.min(count, Math.max(start, last + overscan));
  return { start, end };
}

export interface ScrollTargetInput {
  index: number;
  scrollTop: number;
  viewportHeight: number;
  count: number;
  rowHeight: number;
}

/**
 * Where to scroll so a row comes into view: null when it already is fully visible, otherwise the
 * offset that centres it, kept inside the scrollable range.
 */
export function scrollTargetFor(input: ScrollTargetInput): number | null {
  const { index, scrollTop, viewportHeight, count, rowHeight } = input;
  const top = index * rowHeight;
  if (top >= scrollTop && top + rowHeight <= scrollTop + viewportHeight) return null;
  const max = Math.max(0, count * rowHeight - viewportHeight);
  if (max === 0) return null;
  return Math.min(max, Math.max(0, top - (viewportHeight - rowHeight) / 2));
}
