import type { Box, Placement, PlaceOptions, Side, Size } from './overlay-context.types';
/**
 * Picks the first side of the anchor where the popover fits entirely, aligned to the anchor and
 * clamped into the free area. Pass the previously used side first to keep it sticky. `area` is the
 * viewport (a `Size`) or the part of it left free by the reserved panels (a `Box`); nothing is ever
 * placed outside of it unless the popover is larger than the area itself.
 */
export declare function placePopover(anchor: Box, size: Size, area: Size | Box, prefer?: readonly Side[], options?: PlaceOptions): Placement;
