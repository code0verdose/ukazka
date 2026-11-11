import { idleCss } from './idle.styles';
import { SIZES } from './metrics.constant';
import { DOCK_MARGIN, IDLE_FADE_MS } from './shell.constant';

export const DOCK_CSS = `
.dock {
  position: absolute;
  display: flex;
  align-items: center;
  pointer-events: auto;
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  box-shadow: var(--uk-shadow);
  touch-action: none;
  transition: opacity ${IDLE_FADE_MS}ms var(--uk-ease);
}
${idleCss('.dock')}
.dock[data-open='false'] {
  width: ${SIZES.fab}px;
  height: ${SIZES.fab}px;
  border-radius: ${SIZES.fab / 2}px;
}
.dock[data-open='true'] {
  border-radius: var(--uk-radius-panel);
  padding: ${SIZES.toolPadding}px;
}
.dock[data-dragging] { cursor: grabbing; }

.dock[data-corner='br'] {
  right: calc(${DOCK_MARGIN}px + var(--uk-inset-right, 0px));
  bottom: calc(${DOCK_MARGIN}px + var(--uk-inset-bottom, 0px));
}
.dock[data-corner='bl'] {
  left: calc(${DOCK_MARGIN}px + var(--uk-inset-left, 0px));
  bottom: calc(${DOCK_MARGIN}px + var(--uk-inset-bottom, 0px));
}
.dock[data-corner='tr'] {
  right: calc(${DOCK_MARGIN}px + var(--uk-inset-right, 0px));
  top: ${DOCK_MARGIN}px;
}
.dock[data-corner='tl'] {
  left: calc(${DOCK_MARGIN}px + var(--uk-inset-left, 0px));
  top: ${DOCK_MARGIN}px;
}

.fab {
  position: relative;
  display: grid;
  place-items: center;
  line-height: 0;
  width: ${SIZES.fab - 2}px;
  height: ${SIZES.fab - 2}px;
  border-radius: ${(SIZES.fab - 2) / 2}px;
  color: var(--uk-accent);
  touch-action: none;
  transition: background-color 120ms var(--uk-ease), transform 120ms var(--uk-ease);
}
.fab:hover { background: var(--uk-bg-hover); }
.fab:active { transform: scale(0.97); }
.fab[hidden], .bar[hidden] { display: none; }

.bar { display: flex; align-items: center; gap: ${SIZES.toolGap}px; }
.buttons { display: flex; align-items: center; gap: ${SIZES.toolGap}px; }
.grip {
  display: grid;
  place-items: center;
  line-height: 0;
  width: 20px;
  height: ${SIZES.toolButton}px;
  color: var(--uk-text-dim);
  cursor: grab;
  touch-action: none;
}
.sep { width: 1px; height: 20px; margin: 0 ${SIZES.toolGap}px; background: var(--uk-border); }

.badge {
  position: absolute;
  top: -8px;
  right: -8px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  background: var(--uk-accent);
  color: var(--uk-on-accent);
  font: 600 12px/20px var(--uk-mono);
  text-align: center;
  pointer-events: none;
}
.dot {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 12px;
  height: 12px;
  border-radius: 6px;
  background: var(--uk-on-accent);
  border: 2px solid var(--uk-accent);
  pointer-events: none;
}
.badge[hidden], .dot[hidden] { display: none; }
.uk-iconbtn .badge { top: -4px; right: -4px; }
.uk-iconbtn .dot { right: 0; bottom: 0; }
`;
