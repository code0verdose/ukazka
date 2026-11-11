export type Point = readonly [number, number];

const TOKEN = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+))/g;
/** Numbers a command takes per repetition. */
const ARITY: Readonly<Record<string, number>> = {
  m: 2,
  l: 2,
  h: 1,
  v: 1,
  a: 7,
  z: 0,
};

/**
 * End points of a path, absolute. Only the commands the icon set uses (M L H V A Z, either case).
 * An arc counts by its end point: the arcs of the set are quarter circles between axis-aligned
 * tangents, so they stay inside the box of their end points.
 */
export function pathPoints(d: string): Point[] {
  const points: Point[] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let command = '';
  let args: number[] = [];

  const apply = (): void => {
    const lower = command.toLowerCase();
    const rel = command === lower;
    if (lower === 'z') {
      x = startX;
      y = startY;
      return;
    }
    const at = (index: number): number => args[index] ?? 0;
    if (lower === 'h') x = at(0) + (rel ? x : 0);
    else if (lower === 'v') y = at(0) + (rel ? y : 0);
    else {
      const [ex, ey] = lower === 'a' ? [at(5), at(6)] : [at(0), at(1)];
      x = ex + (rel ? x : 0);
      y = ey + (rel ? y : 0);
    }
    if (lower === 'm') {
      startX = x;
      startY = y;
    }
    points.push([x, y]);
  };

  for (const match of d.matchAll(TOKEN)) {
    if (match[1]) {
      command = match[1];
      args = [];
      if (command.toLowerCase() === 'z') apply();
      continue;
    }
    args.push(Number(match[2]));
    if (args.length === ARITY[command.toLowerCase()]) {
      apply();
      args = [];
      // Further pairs after a move are implicit lines.
      if (command === 'm') command = 'l';
      else if (command === 'M') command = 'L';
    }
  }
  return points;
}

/** Center of the bounding box of all the points of all the paths. */
export function boundsCenter(paths: readonly string[]): { x: number; y: number } {
  const points = paths.flatMap(pathPoints);
  const xs = points.map(([px]) => px);
  const ys = points.map(([, py]) => py);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/** Center of mass of the area of a closed polygon path. */
export function polygonCentroid(d: string): { x: number; y: number } {
  const points = pathPoints(d);
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x0, y0] = points[i] ?? [0, 0];
    const [x1, y1] = points[(i + 1) % points.length] ?? [0, 0];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  return { x: cx / (3 * area), y: cy / (3 * area) };
}
