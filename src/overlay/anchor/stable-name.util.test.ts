import { describe, expect, it } from 'vitest';
import { isStableClass, isStableId } from './stable-name.util';

describe('isStableId', () => {
  it.each(['submit', 'main-nav', 'app', 'user_form'])('keeps %s', (id) => {
    expect(isStableId(id)).toBe(true);
  });

  it.each([
    '',
    ':r1:',
    '«r2»',
    '_r_3_',
    'mantine-abc123',
    'radix-:r4:-trigger',
    'headlessui-menu-button-12',
    'react-aria1234',
    '12345',
    'a1b2c3d4e5f6a7b8',
    'item-123456',
  ])('rejects generated id %s', (id) => {
    expect(isStableId(id)).toBe(false);
  });
});

describe('isStableClass', () => {
  it.each(['card', 'btn-primary', 'card__title', 'card--wide', 'is-open', 'grid2'])(
    'keeps %s',
    (c) => {
      expect(isStableClass(c)).toBe(true);
    },
  );

  it.each([
    '',
    '_card_1a2b3_12',
    'Card_card__aB3dE',
    'card_1a2b3',
    'css-1abcd',
    'css-1abcd-Button',
    'sc-bdnylx',
    'jsx-123456',
    'm_8d3f2dd7',
    'svelte-1abc2d',
    'astro-J7PV25F6',
    'md:p-4',
    'w-1/2',
    '[&>p]:mt-2',
    '9lives',
  ])('rejects unstable class %s', (c) => {
    expect(isStableClass(c)).toBe(false);
  });
});
