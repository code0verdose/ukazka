import type { Box, Size } from '../shell/overlay-context.types';
export declare const PIN_SIZE: 30;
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
export declare function pinPosition(rect: Box, viewport: Size): {
    x: number;
    y: number;
} | null;
/**
 * Moves pins that would cover each other to the left, so every number stays reachable. Spots are
 * handled in the order given: earlier pins keep their place.
 */
export declare function spreadPins(spots: readonly Spot[], step?: 24): Map<number, {
    x: number;
    y: number;
}>;
