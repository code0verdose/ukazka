import { describe, expect, it } from 'vitest';
import { boundsCenter, pathPoints, polygonCentroid } from './icon-geometry.util';

describe('pathPoints', () => {
  it('reads absolute and relative commands into absolute end points', () => {
    expect(pathPoints('M2 3L5 3 5 6z')).toEqual([
      [2, 3],
      [5, 3],
      [5, 6],
    ]);
    expect(pathPoints('M1 1h4v3H2l1 1')).toEqual([
      [1, 1],
      [5, 1],
      [5, 4],
      [2, 4],
      [3, 5],
    ]);
  });

  it('reads packed numbers and arcs by their end points', () => {
    expect(pathPoints('M2 5V3a1 1 0 0 1 1-1h2')).toEqual([
      [2, 5],
      [2, 3],
      [3, 2],
      [5, 2],
    ]);
    expect(pathPoints('M6 4h.01')).toEqual([
      [6, 4],
      [6.01, 4],
    ]);
  });

  it('starts a relative move after a close from the start of the subpath', () => {
    expect(pathPoints('M2 2h2v2zm3 0h1')).toEqual([
      [2, 2],
      [4, 2],
      [4, 4],
      [5, 2],
      [6, 2],
    ]);
  });
});

describe('boundsCenter', () => {
  it('is the middle of the bounding box of all the paths', () => {
    expect(boundsCenter(['M0 0h4', 'M2 2v6'])).toEqual({ x: 2, y: 4 });
  });
});

describe('polygonCentroid', () => {
  it('is the center of mass of the area', () => {
    const c = polygonCentroid('M0 0 6 0 6 6 0 6z');
    expect(c.x).toBeCloseTo(3);
    expect(c.y).toBeCloseTo(3);
    const t = polygonCentroid('M0 0 6 0 0 6z');
    expect(t.x).toBeCloseTo(2);
    expect(t.y).toBeCloseTo(2);
  });
});
