import type { Size } from './overlay-context.types';
import { DOCK_CORNER_STORAGE_KEY } from './shell.constant';

export type Corner = 'tl' | 'tr' | 'bl' | 'br';

const CORNERS: readonly Corner[] = ['tl', 'tr', 'bl', 'br'];
const RESTING_CORNER: Corner = 'br';

export function parseCorner(value: unknown): Corner | null {
  return CORNERS.find((corner) => corner === value) ?? null;
}

export function nearestCorner(point: { x: number; y: number }, viewport: Size): Corner {
  const horizontal = point.x < viewport.width / 2 ? 'l' : 'r';
  const vertical = point.y < viewport.height / 2 ? 't' : 'b';
  return `${vertical}${horizontal}` as Corner;
}

type StorageGetter = () => Storage;

export function readCorner(getStorage: StorageGetter = () => localStorage): Corner {
  try {
    return parseCorner(getStorage().getItem(DOCK_CORNER_STORAGE_KEY)) ?? RESTING_CORNER;
  } catch {
    return RESTING_CORNER;
  }
}

export function writeCorner(corner: Corner, getStorage: StorageGetter = () => localStorage): void {
  try {
    getStorage().setItem(DOCK_CORNER_STORAGE_KEY, corner);
  } catch {
    // Storage can be blocked; the position is a convenience only.
  }
}
