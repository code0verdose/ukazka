import { describe, expect, it } from 'vitest';
import { displayComponent } from './display-component.util';

describe('displayComponent', () => {
  it('is null for an empty chain', () => {
    expect(displayComponent([])).toBeNull();
  });

  it('takes the nearest app component as before', () => {
    expect(displayComponent(['Hero', 'HomePage', 'App'])).toBe('Hero');
  });

  it('takes the outermost library component of the leading series, with a short name', () => {
    expect(
      displayComponent([
        '@mantine/core/Box',
        '@mantine/core/UnstyledButton',
        '@mantine/core/Button',
        'Hero',
        'HomePage',
        'App',
      ]),
    ).toBe('Button');
  });

  it('stops the series at a different package prefix', () => {
    expect(displayComponent(['@a/ui/Icon', '@b/ui/Card', 'App'])).toBe('Icon');
  });

  it('does not extend the series past an app component', () => {
    expect(displayComponent(['@mantine/core/Box', 'Hero', '@mantine/core/Button'])).toBe('Box');
  });

  it('shortens a lone library name', () => {
    expect(displayComponent(['@mantine/core/Text'])).toBe('Text');
  });
});
