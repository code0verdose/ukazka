import { describe, expect, it } from 'vitest';
import { INSPECT_CSS } from '../inspect/inspect.styles';
import { LAYERS_CSS } from '../layers/layers.styles';
import { NOTES_CSS } from '../notes/notes.styles';
import { DOCK_CSS } from './dock.styles';
import { idleCss } from './idle.styles';
import { IDLE_FADE_MS } from './shell.constant';
import { TOKENS_CSS } from './tokens.styles';

/** The declaration block of the first rule whose selector list is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
}

describe('idleCss', () => {
  const css = idleCss('.thing');

  it('makes the element translucent by the variable at rest', () => {
    expect(rule(css, '.thing')).toContain('opacity: var(--uk-idle-opacity, 0.5);');
  });

  it('makes it solid under the pointer, with the keyboard focus inside and while dragged', () => {
    const solid = rule(css, '.thing:hover,\n.thing:has(:focus-visible),\n.thing[data-dragging]');
    expect(solid).toContain('opacity: 1;');
  });

  it('fades in 160 ms', () => {
    expect(IDLE_FADE_MS).toBe(160);
  });
});

describe('what rests translucent', () => {
  it.each([
    ['floating button and toolbar', DOCK_CSS, '.dock'],
    ['breadcrumb strip', INSPECT_CSS, '.crumbs'],
    ['layers panel', LAYERS_CSS, '.lp'],
    ['notes panel', NOTES_CSS, '.np'],
  ])('%s has the resting rule', (_name, css, selector) => {
    expect(css).toContain(idleCss(selector));
    expect(css).toContain(`opacity ${IDLE_FADE_MS}ms`);
  });

  it('does not touch the windows, the chip, the pins, the tips or the x-ray', () => {
    const flat = (css: string, selector: string) => rule(css, selector);
    for (const selector of ['.win', '.win-card', '.pin', '.pin-face']) {
      expect(flat(NOTES_CSS, selector), selector).not.toContain('--uk-idle-opacity');
    }
    for (const selector of ['.hl-chip', '.hl-box', '.xray']) {
      expect(flat(INSPECT_CSS + LAYERS_CSS, selector), selector).not.toContain('--uk-idle-opacity');
    }
    expect(rule(TOKENS_CSS, '.uk-tip')).not.toContain('--uk-idle-opacity');
    expect(rule(TOKENS_CSS, '.uk-chip')).not.toContain('--uk-idle-opacity');
    const withRule = [DOCK_CSS, INSPECT_CSS, LAYERS_CSS, NOTES_CSS, TOKENS_CSS].join('');
    expect(withRule.match(/--uk-idle-opacity/g)).toHaveLength(4);
  });

  it('puts the tooltip outside the toolbar, so its opacity is not multiplied by the toolbar', () => {
    // Structure is checked in dock.view.test.ts; here only that the tip rule has no own opacity.
    expect(rule(TOKENS_CSS, '.uk-tip')).not.toContain('opacity');
  });
});
