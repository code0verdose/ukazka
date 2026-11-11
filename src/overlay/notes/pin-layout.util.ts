import { SIZES } from '../shell/metrics.constant';
import type { Box, Size } from '../shell/overlay-context.types';

export const PIN_SIZE = SIZES.pin;
const EDGE = 2;

export interface Spot {
  id: number;
  x: number;
  y: number;
}

/**
 * Where the pin of an element goes: its center sits on the top right corner of the box. Returns
 * null when the element has no box or is wholly off screen; a partly visible element keeps its pin
 * inside the screen.
 */
export function pinPosition(rect: Box, viewport: Size): { x: number; y: number } | null {
  if (rect.width === 0 && rect.height === 0) return null;
  if (
    rect.x + rect.width < 0 ||
    rect.y + rect.height < 0 ||
    rect.x > viewport.width ||
    rect.y > viewport.height
  ) {
    return null;
  }
  const clamp = (value: number, max: number) =>
    Math.max(EDGE, Math.min(value, max - PIN_SIZE - EDGE));
  return {
    x: clamp(rect.x + rect.width - PIN_SIZE / 2, viewport.width),
    y: clamp(rect.y - PIN_SIZE / 2, viewport.height),
  };
}

/**
 * Moves pins that would cover each other to the left, so every number stays reachable. Spots are
 * handled in the order given: earlier pins keep their place.
 */
export function spreadPins(
  spots: readonly Spot[],
  step = SIZES.pinStep,
): Map<number, { x: number; y: number }> {
  const placed: Array<{ x: number; y: number }> = [];
  const result = new Map<number, { x: number; y: number }>();
  const collides = (x: number, y: number) =>
    placed.some((other) => Math.abs(other.x - x) < step && Math.abs(other.y - y) < step);
  for (const spot of spots) {
    let x = spot.x;
    for (let tries = 0; tries < 8 && collides(x, spot.y) && x - step >= EDGE; tries++) x -= step;
    placed.push({ x, y: spot.y });
    result.set(spot.id, { x, y: spot.y });
  }
  return result;
}
