import { DOCK_MARGIN } from './shell.constant';

export const DOCK_CSS = `
.dock {
  position: absolute;
  display: flex;
  align-items: center;
  pointer-events: auto;
  height: 40px;
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  box-shadow: var(--uk-shadow);
  touch-action: none;
}
.dock[data-open='false'] { width: 40px; border-radius: 20px; }
.dock[data-open='true'] { border-radius: var(--uk-radius-panel); padding: 0 4px; }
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 19px;
  color: var(--uk-accent);
  touch-action: none;
}
.fab:hover { background: var(--uk-bg-hover); }
.fab[hidden], .bar[hidden] { display: none; }

.bar { display: flex; align-items: center; gap: 2px; }
.buttons { display: flex; align-items: center; gap: 2px; }
.grip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 32px;
  color: var(--uk-text-dim);
  cursor: grab;
  touch-action: none;
}
.sep { width: 1px; height: 18px; margin: 0 4px; background: var(--uk-border); }

.badge {
  position: absolute;
  top: -7px;
  right: -7px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--uk-accent);
  color: var(--uk-on-accent);
  font: 600 11px/18px var(--uk-mono);
  text-align: center;
  pointer-events: none;
}
.dot {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 10px;
  height: 10px;
  border-radius: 5px;
  background: var(--uk-on-accent);
  border: 2px solid var(--uk-accent);
  pointer-events: none;
}
.badge[hidden], .dot[hidden] { display: none; }
.uk-iconbtn .badge { top: -4px; right: -4px; }
.uk-iconbtn .dot { right: 0; bottom: 0; }
`;
