import type { Box, Placement, PlaceOptions, Side, Size } from './overlay-context.types';

/** Order from the overlay spec: right, below, left, above. */
const DEFAULT_ORDER: readonly Side[] = ['right', 'bottom', 'left', 'top'];

function clamp(value: number, min: number, max: number): number {
  // When the range is empty (popover larger than the screen) the minimum wins.
  return Math.max(min, Math.min(value, max));
}

/**
 * Picks the first side of the anchor where the popover fits entirely, aligned to the anchor and
 * clamped into the free area. Pass the previously used side first to keep it sticky. `area` is the
 * viewport (a `Size`) or the part of it left free by the reserved panels (a `Box`); nothing is ever
 * placed outside of it unless the popover is larger than the area itself.
 */
export function placePopover(
  anchor: Box,
  size: Size,
  area: Size | Box,
  prefer: readonly Side[] = DEFAULT_ORDER,
  options: PlaceOptions = {},
): Placement {
  const gap = options.gap ?? 8;
  const margin = options.margin ?? 8;
  const left = 'x' in area ? area.x : 0;
  const top = 'y' in area ? area.y : 0;
  const right = left + area.width;
  const bottom = top + area.height;
  const order = prefer.length > 0 ? prefer : DEFAULT_ORDER;

  const space: Record<Side, number> = {
    right: right - (anchor.x + anchor.width) - margin,
    left: anchor.x - left - margin,
    bottom: bottom - (anchor.y + anchor.height) - margin,
    top: anchor.y - top - margin,
  };
  const need: Record<Side, number> = {
    right: size.width + gap,
    left: size.width + gap,
    bottom: size.height + gap,
    top: size.height + gap,
  };

  const clampX = (x: number) => clamp(x, left + margin, right - size.width - margin);
  const clampY = (y: number) => clamp(y, top + margin, bottom - size.height - margin);
  const alignX = clampX(anchor.x);
  const alignY = clampY(anchor.y);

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
  if (fits) {
    // An anchor that lies partly under a reserved panel may still push the popover into it.
    const placed = at(fits);
    return { x: clampX(placed.x), y: clampY(placed.y), side: fits };
  }

  if (options.fallback === 'inside') return { x: alignX, y: alignY, side: 'inside' };

  const best = order.reduce((a, b) => (space[b] > space[a] ? b : a));
  const placed = at(best);
  return {
    x: clampX(placed.x),
    y: clampY(placed.y),
    side: best,
  };
}
