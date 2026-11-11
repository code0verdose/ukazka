import { describe, expect, it } from 'vitest';
import type { Anchor } from '../../shared';
import { anchorSummary } from './anchor-summary.util';

const base: Anchor = {
  selector: 'div',
  path: ['main', 'div.card'],
  tag: 'div',
  rect: { x: 0, y: 0, width: 1, height: 1 },
};

describe('anchorSummary', () => {
  it('prefers the component name and the element source', () => {
    const anchor = {
      ...base,
      components: ['PriceCard'],
      source: { file: 'src/card.tsx', line: 12, column: 5 },
    };
    expect(anchorSummary(anchor)).toEqual({ name: 'PriceCard', place: 'src/card.tsx:12' });
  });

  it('falls back to the element label and the nearest source', () => {
    const anchor = {
      ...base,
      sourceNearest: { file: 'src/page.tsx', line: 3, column: 1, distance: 2 },
    };
    expect(anchorSummary(anchor)).toEqual({ name: 'div.card', place: 'src/page.tsx:3' });
  });

  it('has no place without a source, and uses the tag without a path', () => {
    expect(anchorSummary({ ...base, path: [] })).toEqual({ name: 'div', place: null });
  });

  it('names a library component the same way the inspector does', () => {
    const anchor = { ...base, components: ['@mantine/core/Box', '@mantine/core/Button', 'Hero'] };
    expect(anchorSummary(anchor).name).toBe('Button');
  });
});
