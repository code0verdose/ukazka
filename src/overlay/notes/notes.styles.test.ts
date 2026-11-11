import { describe, expect, it } from 'vitest';
import { SIZES } from '../shell/metrics.constant';
import { NOTES_CSS, PANEL_WIDTH } from './notes.styles';
import { PIN_SIZE } from './pin-layout.util';

describe('notes geometry', () => {
  it('takes the panel width of the inset and of the styles from one source', () => {
    expect(PANEL_WIDTH).toBe(SIZES.notesPanelWidth);
    expect(NOTES_CSS).toContain(`width: ${PANEL_WIDTH}px;`);
  });

  it('draws the pin at the size the layout counts with', () => {
    expect(PIN_SIZE).toBe(SIZES.pin);
    expect(NOTES_CSS).toContain(`width: ${PIN_SIZE}px;`);
    expect(NOTES_CSS).toContain(`height: ${PIN_SIZE}px;`);
  });
});
