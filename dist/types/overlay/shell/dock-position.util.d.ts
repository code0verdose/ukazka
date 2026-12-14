import type { Size } from './overlay-context.types';
export type Corner = 'tl' | 'tr' | 'bl' | 'br';
export declare function parseCorner(value: unknown): Corner | null;
export declare function nearestCorner(point: {
    x: number;
    y: number;
}, viewport: Size): Corner;
type StorageGetter = () => Storage;
export declare function readCorner(getStorage?: StorageGetter): Corner;
export declare function writeCorner(corner: Corner, getStorage?: StorageGetter): void;
export {};
