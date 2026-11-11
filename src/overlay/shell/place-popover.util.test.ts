import { describe, expect, it } from 'vitest';
import { placePopover } from './place-popover.util';

const viewport = { width: 1000, height: 800 };
const size = { width: 200, height: 100 };

describe('placePopover', () => {
  it('prefers the right side, then bottom, left, top', () => {
    const anchor = { x: 100, y: 100, width: 50, height: 40 };
    expect(placePopover(anchor, size, viewport)).toEqual({ x: 158, y: 100, side: 'right' });
  });

  it('goes below when there is no room on the right', () => {
    const anchor = { x: 900, y: 100, width: 80, height: 40 };
    const result = placePopover(anchor, size, viewport);
    expect(result.side).toBe('bottom');
    expect(result.y).toBe(148);
  });

  it('goes left when right and bottom are taken', () => {
    const anchor = { x: 900, y: 760, width: 80, height: 30 };
    expect(placePopover(anchor, size, viewport).side).toBe('left');
  });

  it('goes on top when only the top is free', () => {
    const anchor = { x: 10, y: 750, width: 990, height: 40 };
    const result = placePopover(anchor, size, viewport);
    expect(result.side).toBe('top');
    expect(result.y).toBe(750 - 8 - 100);
  });

  it('clamps the cross axis into the viewport', () => {
    const anchor = { x: 100, y: 780, width: 50, height: 20 };
    const result = placePopover(anchor, size, viewport, ['right']);
    expect(result).toEqual({ x: 158, y: 800 - 100 - 8, side: 'right' });
    const wide = placePopover({ x: 950, y: 100, width: 40, height: 20 }, size, viewport, [
      'bottom',
    ]);
    expect(wide.x).toBe(1000 - 200 - 8);
  });

  it('honours a custom order and keeps a sticky side first', () => {
    const anchor = { x: 300, y: 300, width: 100, height: 50 };
    expect(placePopover(anchor, size, viewport, ['top', 'bottom']).side).toBe('top');
    expect(placePopover(anchor, size, viewport, ['bottom', 'top']).side).toBe('bottom');
  });

  it('falls back to the roomiest side when nothing fits', () => {
    const anchor = { x: 0, y: 0, width: 1000, height: 600 };
    const result = placePopover(anchor, size, viewport);
    expect(result.side).toBe('bottom');
    expect(result.y).toBeLessThanOrEqual(800 - 100 - 8);
  });

  it('can fall back to the inside of the anchor', () => {
    const tight = placePopover(
      { x: 40, y: 10, width: 300, height: 780 },
      { width: 100, height: 20 },
      viewport,
      ['top', 'bottom'],
      { fallback: 'inside', margin: 8 },
    );
    expect(tight).toEqual({ x: 40, y: 10, side: 'inside' });
  });

  it('keeps an inside placement on screen when the anchor starts above the viewport', () => {
    const result = placePopover(
      { x: 40, y: -300, width: 300, height: 1200 },
      { width: 100, height: 20 },
      viewport,
      ['top', 'bottom'],
      { fallback: 'inside' },
    );
    expect(result).toEqual({ x: 40, y: 8, side: 'inside' });
  });

  it('never returns a position outside the viewport for a popover larger than the screen', () => {
    const result = placePopover(
      { x: 10, y: 10, width: 20, height: 20 },
      { width: 2000, height: 2000 },
      viewport,
    );
    expect(result.x).toBe(8);
    expect(result.y).toBe(8);
  });

  it('uses the default order when the preference list is empty', () => {
    const anchor = { x: 100, y: 100, width: 50, height: 40 };
    expect(placePopover(anchor, size, viewport, []).side).toBe('right');
  });
});

describe('placePopover inside a free area', () => {
  // A 340px panel on the left, a 380px panel on the right and a 34px strip at the bottom.
  const free = { x: 340, y: 0, width: 280, height: 766 };
  const small = { width: 200, height: 100 };
  const isInside = (p: { x: number; y: number }) =>
    p.x >= free.x &&
    p.y >= free.y &&
    p.x + small.width <= free.x + free.width &&
    p.y + small.height <= free.y + free.height;

  it('never puts a popover under the left panel', () => {
    const anchor = { x: 0, y: 200, width: 100, height: 40 };
    const result = placePopover(anchor, small, free);
    expect(result.x).toBeGreaterThanOrEqual(free.x + 8);
  });

  it('never puts a popover over the strip at the bottom', () => {
    const anchor = { x: 400, y: 740, width: 100, height: 20 };
    const result = placePopover(anchor, small, free);
    expect(result.y + small.height).toBeLessThanOrEqual(free.y + free.height - 8);
  });

  it('keeps every placement inside the area wherever the anchor is', () => {
    for (const x of [0, 340, 500, 900]) {
      for (const y of [0, 300, 700, 790]) {
        const result = placePopover({ x, y, width: 60, height: 30 }, small, free);
        expect(isInside(result)).toBe(true);
      }
    }
  });

  it('keeps the inside fallback within the area', () => {
    const result = placePopover(
      { x: 0, y: 0, width: 900, height: 900 },
      { width: 100, height: 40 },
      free,
      ['right'],
      { fallback: 'inside' },
    );
    expect(result).toEqual({ x: 348, y: 8, side: 'inside' });
  });
});
