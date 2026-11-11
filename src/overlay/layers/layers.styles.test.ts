import { describe, expect, it } from 'vitest';
import { SIZES } from '../shell/metrics.constant';
import { INDENT, PANEL_WIDTH, ROW_HEIGHT } from './layers.constant';
import { LAYERS_CSS } from './layers.styles';

describe('layers panel geometry', () => {
  it('takes the row height of the window calculation and of the styles from one source', () => {
    expect(ROW_HEIGHT).toBe(SIZES.layerRowHeight);
    expect(LAYERS_CSS).toContain(`height: ${ROW_HEIGHT}px;`);
  });

  it('takes the indent step from the same source in code and styles', () => {
    expect(INDENT).toBe(SIZES.layerIndent);
    expect(LAYERS_CSS).toContain(`* ${INDENT}px)`);
  });

  it('takes the panel width of the inset and of the styles from one source', () => {
    expect(PANEL_WIDTH).toBe(SIZES.layersPanelWidth);
    expect(LAYERS_CSS).toContain(`width: ${PANEL_WIDTH}px;`);
  });
});
