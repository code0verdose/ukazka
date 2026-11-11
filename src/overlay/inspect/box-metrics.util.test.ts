// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { expandBox, insetBox, readBoxMetrics, sameBox } from './box-metrics.util';

function fakeStyle(values: Record<string, string>): CSSStyleDeclaration {
  return new Proxy({} as CSSStyleDeclaration, {
    get: (_target, key) => values[String(key)] ?? '0px',
  });
}

describe('readBoxMetrics', () => {
  it('reads margin, padding and border widths per side as numbers', () => {
    const style = fakeStyle({
      marginTop: '8px',
      marginRight: '16px',
      marginBottom: '8.5px',
      marginLeft: '0px',
      paddingTop: '4px',
      borderLeftWidth: '2px',
    });
    const metrics = readBoxMetrics(document.createElement('div'), () => style);
    expect(metrics.margin).toEqual({ top: 8, right: 16, bottom: 8.5, left: 0 });
    expect(metrics.padding).toEqual({ top: 4, right: 0, bottom: 0, left: 0 });
    expect(metrics.border).toEqual({ top: 0, right: 0, bottom: 0, left: 2 });
  });

  it('treats keywords such as auto as zero and clamps negative margins to zero', () => {
    const style = fakeStyle({ marginTop: 'auto', marginLeft: '-12px', paddingTop: 'normal' });
    const metrics = readBoxMetrics(document.createElement('div'), () => style);
    expect(metrics.margin.top).toBe(0);
    expect(metrics.margin.left).toBe(0);
    expect(metrics.padding.top).toBe(0);
  });
});

describe('box geometry', () => {
  const rect = { x: 100, y: 50, width: 200, height: 80 };

  it('expandBox grows the rect outward by the given sides', () => {
    expect(expandBox(rect, { top: 10, right: 20, bottom: 30, left: 40 })).toEqual({
      x: 60,
      y: 40,
      width: 260,
      height: 120,
    });
  });

  it('insetBox shrinks the rect inward and never goes negative', () => {
    expect(insetBox(rect, { top: 2, right: 2, bottom: 2, left: 2 })).toEqual({
      x: 102,
      y: 52,
      width: 196,
      height: 76,
    });
    expect(insetBox(rect, { top: 100, right: 150, bottom: 100, left: 150 })).toMatchObject({
      width: 0,
      height: 0,
    });
  });

  it('sameBox compares all four numbers', () => {
    expect(sameBox(rect, { ...rect })).toBe(true);
    expect(sameBox(rect, { ...rect, y: 51 })).toBe(false);
    expect(sameBox(null, rect)).toBe(false);
    expect(sameBox(null, null)).toBe(true);
  });
});
