export type Point = readonly [number, number];
/**
 * End points of a path, absolute. Only the commands the icon set uses (M L H V A Z, either case).
 * An arc counts by its end point: the arcs of the set are quarter circles between axis-aligned
 * tangents, so they stay inside the box of their end points.
 */
export declare function pathPoints(d: string): Point[];
/** Center of the bounding box of all the points of all the paths. */
export declare function boundsCenter(paths: readonly string[]): {
    x: number;
    y: number;
};
/** Center of mass of the area of a closed polygon path. */
export declare function polygonCentroid(d: string): {
    x: number;
    y: number;
};
