import { describe, expect, it } from 'vitest';
import { scrollTargetFor, visibleWindow } from './layer-window.util';

describe('visibleWindow', () => {
  const base = { rowHeight: 24, overscan: 2 };

  it('covers the viewport plus the spare rows on both sides', () => {
    // Rows 10..14 are visible (240px to 360px), two spare rows each way.
    expect(visibleWindow({ ...base, scrollTop: 240, viewportHeight: 120, count: 100 })).toEqual({
      start: 8,
      end: 17,
    });
  });

  it('includes a row that is only partly visible', () => {
    expect(visibleWindow({ ...base, scrollTop: 250, viewportHeight: 24, count: 100 })).toEqual({
      start: 8,
      end: 14,
    });
  });

  it('stays inside the list', () => {
    expect(visibleWindow({ ...base, scrollTop: 0, viewportHeight: 100, count: 3 })).toEqual({
      start: 0,
      end: 3,
    });
    expect(visibleWindow({ ...base, scrollTop: 5000, viewportHeight: 100, count: 10 })).toEqual({
      start: 10,
      end: 10,
    });
  });

  it('is empty for an empty list', () => {
    expect(visibleWindow({ ...base, scrollTop: 0, viewportHeight: 100, count: 0 })).toEqual({
      start: 0,
      end: 0,
    });
  });
});

describe('scrollTargetFor', () => {
  const view = { rowHeight: 24, viewportHeight: 240, count: 100 };

  it('does not scroll to a row that is fully visible', () => {
    expect(scrollTargetFor({ ...view, index: 12, scrollTop: 240 })).toBeNull();
  });

  it('centres a row below the window', () => {
    expect(scrollTargetFor({ ...view, index: 50, scrollTop: 0 })).toBe(50 * 24 - (240 - 24) / 2);
  });

  it('centres a row above the window', () => {
    expect(scrollTargetFor({ ...view, index: 5, scrollTop: 1000 })).toBe(5 * 24 - (240 - 24) / 2);
  });

  it('treats a row cut by the edge as not visible', () => {
    expect(scrollTargetFor({ ...view, index: 20, scrollTop: 250 })).not.toBeNull();
  });

  it('never scrolls past the ends', () => {
    expect(scrollTargetFor({ ...view, index: 1, scrollTop: 1000 })).toBe(0);
    expect(scrollTargetFor({ ...view, index: 99, scrollTop: 0 })).toBe(100 * 24 - 240);
  });

  it('does nothing in a list shorter than the viewport', () => {
    expect(scrollTargetFor({ ...view, count: 5, index: 4, scrollTop: 0 })).toBeNull();
  });
});
