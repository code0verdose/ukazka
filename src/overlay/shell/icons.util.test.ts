// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { boundsCenter, polygonCentroid } from './icon-geometry.util';
import { createIcon, ICON_NAMES, ICON_PATHS } from './icons.util';
import { TOKENS_CSS } from './tokens.styles';

const FIELD_CENTER = 8;
const TOLERANCE = 0.25;

describe('icon drawings', () => {
  it.each(ICON_NAMES.filter((name) => name !== 'cursor'))(
    '%s is centered in the 16x16 field by its bounds',
    (name) => {
      const c = boundsCenter(ICON_PATHS[name]);
      expect(Math.abs(c.x - FIELD_CENTER)).toBeLessThanOrEqual(TOLERANCE);
      expect(Math.abs(c.y - FIELD_CENTER)).toBeLessThanOrEqual(TOLERANCE);
    },
  );

  it('the pointer arrow is centered by the center of mass of its area', () => {
    const [outline] = ICON_PATHS.cursor;
    const c = polygonCentroid(outline);
    expect(Math.abs(c.x - FIELD_CENTER)).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(c.y - FIELD_CENTER)).toBeLessThanOrEqual(TOLERANCE);
  });
});

describe('icon element', () => {
  it.each(ICON_NAMES)('%s is a block svg', (name) => {
    const svg = createIcon(name);
    expect(svg.style.display).toBe('block');
    expect(svg.parentElement).toBeNull();
  });
});

describe('icon containers', () => {
  it('center the icon by a grid with a zero line height, not by a text baseline', () => {
    const rule = (selector: string) =>
      TOKENS_CSS.split('}')
        .map((block) => block.trim())
        .find((block) => block.startsWith(`${selector} {`)) ?? '';
    for (const selector of ['.uk-iconbtn', '.uk-icon-slot']) {
      const block = rule(selector);
      expect(block, selector).toContain('display: grid;');
      expect(block, selector).toContain('place-items: center;');
      expect(block, selector).toContain('line-height: 0;');
    }
  });
});
