import { describe, expect, it } from 'vitest';
import { SIZES } from '../shell/metrics.constant';
import { PIN_SIZE, pinPosition, spreadPins } from './pin-layout.util';

const viewport = { width: 1000, height: 800 };

describe('pinPosition', () => {
  it('centers the pin on the top right corner', () => {
    expect(pinPosition({ x: 100, y: 200, width: 300, height: 50 }, viewport)).toEqual({
      x: 400 - PIN_SIZE / 2,
      y: 200 - PIN_SIZE / 2,
    });
  });

  it('keeps the pin on screen when only part of the element is visible', () => {
    expect(pinPosition({ x: 900, y: -10, width: 300, height: 50 }, viewport)).toEqual({
      x: 1000 - PIN_SIZE - 2,
      y: 2,
    });
  });

  it.each([
    ['above', { x: 0, y: -100, width: 50, height: 50 }],
    ['below', { x: 0, y: 900, width: 50, height: 50 }],
    ['left', { x: -100, y: 0, width: 50, height: 50 }],
    ['right', { x: 1100, y: 0, width: 50, height: 50 }],
    ['boxless', { x: 0, y: 0, width: 0, height: 0 }],
  ])('draws nothing for an element that is %s', (_name, rect) => {
    expect(pinPosition(rect, viewport)).toBeNull();
  });
});

describe('spreadPins', () => {
  it('leaves pins that do not touch where they are', () => {
    const spots = [
      { id: 1, x: 100, y: 100 },
      { id: 2, x: 300, y: 100 },
    ];
    expect(spreadPins(spots).get(2)).toEqual({ x: 300, y: 100 });
  });

  it('moves a pin that would cover an earlier one', () => {
    const spots = [
      { id: 1, x: 100, y: 100 },
      { id: 2, x: 104, y: 102 },
      { id: 3, x: 100, y: 100 },
    ];
    const result = spreadPins(spots);
    expect(result.get(1)).toEqual({ x: 100, y: 100 });
    expect(result.get(2)).toEqual({ x: 104 - 2 * SIZES.pinStep, y: 102 });
    expect(result.get(3)).toEqual({ x: 100 - 3 * SIZES.pinStep, y: 100 });
  });

  it('stops at the screen edge instead of leaving the screen', () => {
    const spots = [
      { id: 1, x: 10, y: 10 },
      { id: 2, x: 10, y: 10 },
    ];
    const result = spreadPins(spots);
    expect(result.get(2)?.x).toBeGreaterThanOrEqual(2);
  });
});
