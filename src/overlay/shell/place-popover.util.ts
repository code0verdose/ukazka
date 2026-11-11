import type { Box, Placement, PlaceOptions, Side, Size } from './overlay-context.types';

/** Order from the overlay spec: right, below, left, above. */
const DEFAULT_ORDER: readonly Side[] = ['right', 'bottom', 'left', 'top'];

function clamp(value: number, min: number, max: number): number {
  // When the range is empty (popover larger than the screen) the minimum wins.
  return Math.max(min, Math.min(value, max));
}

/**
 * Picks the first side of the anchor where the popover fits entirely, aligned to the anchor and
 * clamped into the viewport. Pass the previously used side first to keep it sticky.
 */
export function placePopover(
  anchor: Box,
  size: Size,
  viewport: Size,
  prefer: readonly Side[] = DEFAULT_ORDER,
  options: PlaceOptions = {},
): Placement {
  const gap = options.gap ?? 8;
  const margin = options.margin ?? 8;
  const order = prefer.length > 0 ? prefer : DEFAULT_ORDER;

  const space: Record<Side, number> = {
    right: viewport.width - (anchor.x + anchor.width) - margin,
    left: anchor.x - margin,
    bottom: viewport.height - (anchor.y + anchor.height) - margin,
    top: anchor.y - margin,
  };
  const need: Record<Side, number> = {
    right: size.width + gap,
    left: size.width + gap,
    bottom: size.height + gap,
    top: size.height + gap,
  };

  const alignX = clamp(anchor.x, margin, viewport.width - size.width - margin);
  const alignY = clamp(anchor.y, margin, viewport.height - size.height - margin);

  function at(side: Side): Placement {
    switch (side) {
      case 'right':
        return { x: anchor.x + anchor.width + gap, y: alignY, side };
      case 'left':
        return { x: anchor.x - gap - size.width, y: alignY, side };
      case 'bottom':
        return { x: alignX, y: anchor.y + anchor.height + gap, side };
      case 'top':
        return { x: alignX, y: anchor.y - gap - size.height, side };
    }
  }

  const fits = order.find((side) => space[side] >= need[side]);
  if (fits) return at(fits);

  if (options.fallback === 'inside') return { x: alignX, y: alignY, side: 'inside' };

  const best = order.reduce((a, b) => (space[b] > space[a] ? b : a));
  const placed = at(best);
  return {
    x: clamp(placed.x, margin, viewport.width - size.width - margin),
    y: clamp(placed.y, margin, viewport.height - size.height - margin),
    side: best,
  };
}
