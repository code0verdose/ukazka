// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStyles } from './computed-styles.util';

function styled(values: Record<string, string>): Element {
  const element = document.createElement('div');
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({
    getPropertyValue: (prop: string) => values[prop] ?? '',
  } as CSSStyleDeclaration);
  return element;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('readStyles', () => {
  it('drops values that say nothing', () => {
    const element = styled({
      display: 'block',
      position: 'static',
      width: '100px',
      gap: 'normal',
      margin: '0px',
      padding: '0px 0px 0px 0px',
      'font-weight': '400',
      'background-color': 'rgba(0, 0, 0, 0)',
      'border-radius': '0px',
      color: 'rgb(0, 0, 0)',
    });
    expect(readStyles(element)).toEqual({
      display: 'block',
      width: '100px',
      color: 'rgb(0, 0, 0)',
    });
  });

  it('drops a transparent background and a normal gap written the other way', () => {
    const element = styled({ 'background-color': 'transparent', gap: 'normal normal' });
    expect(readStyles(element)).toEqual({});
  });

  it('keeps meaningful values', () => {
    const values = {
      position: 'absolute',
      gap: '8px',
      margin: '0px 16px',
      padding: '4px 0px 0px 0px',
      'background-color': 'rgb(1, 2, 3)',
      'border-radius': '4px',
      'font-weight': '700',
    };
    expect(readStyles(styled(values))).toEqual(values);
  });

  it('keeps a bold keyword and a color with alpha', () => {
    const values = { 'font-weight': 'bold', 'background-color': 'rgba(0, 0, 0, 0.5)' };
    expect(readStyles(styled(values))).toEqual(values);
  });
});
