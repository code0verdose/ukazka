import { idleCss } from '../shell/idle.styles';
import { SIZES } from '../shell/metrics.constant';
import { IDLE_FADE_MS } from '../shell/shell.constant';
import { INDENT, PANEL_SLIDE_MS, PANEL_WIDTH, ROW_HEIGHT, ROW_PADDING_X } from './layers.constant';

export const LAYERS_CSS = `
.xray {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.lp {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: ${PANEL_WIDTH}px;
  display: flex;
  flex-direction: column;
  background: var(--uk-bg);
  border-right: 1px solid var(--uk-border);
  pointer-events: auto;
  transform: translateX(-100%);
  visibility: hidden;
  transition:
    transform ${PANEL_SLIDE_MS}ms var(--uk-ease),
    opacity ${IDLE_FADE_MS}ms var(--uk-ease),
    visibility 0s linear ${PANEL_SLIDE_MS}ms;
}
.lp[data-open] {
  transform: none;
  visibility: visible;
  transition:
    transform ${PANEL_SLIDE_MS}ms var(--uk-ease),
    opacity ${IDLE_FADE_MS}ms var(--uk-ease),
    visibility 0s;
}
${idleCss('.lp')}
.lp [hidden] { display: none !important; }

.lp-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: ${SIZES.panelHeadHeight}px;
  padding: 0 6px 0 16px;
  border-bottom: 1px solid var(--uk-border);
}
.lp-close { width: ${SIZES.closePanel}px; height: ${SIZES.closePanel}px; }
.lp-title { margin: 0; font-size: var(--uk-font-size); font-weight: 600; }

.lp-scroll {
  flex: 1;
  min-height: 0;
  position: relative;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--uk-border) transparent;
}
.lp-tree { position: relative; contain: layout style; }

.lp-row {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: ${ROW_HEIGHT}px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 ${ROW_PADDING_X}px 0 calc(${ROW_PADDING_X}px + var(--lp-level, 0) * ${INDENT}px);
  font-size: var(--uk-font-small);
  transition: background-color 120ms var(--uk-ease);
  white-space: nowrap;
  overflow: hidden;
  cursor: default;
  user-select: none;
}
.lp-row[data-hover] { background: var(--uk-bg-hover); }
.lp-row[data-selected] {
  background: var(--uk-accent-16);
  box-shadow: inset 2px 0 0 var(--uk-accent);
}
.lp-row:focus-visible {
  outline: 2px solid var(--uk-accent);
  outline-offset: -2px;
}

.lp-guides { position: absolute; inset: 0; pointer-events: none; }
.lp-guides i {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--uk-border);
}

.lp-twisty {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: ${ROW_HEIGHT}px;
  margin: 0 -2px;
  color: var(--uk-text-dim);
}
.lp-twisty svg { transition: transform 110ms var(--uk-ease); }
.lp-row[data-open] .lp-twisty svg { transform: rotate(90deg); }
.lp-row:not([data-parent]) .lp-twisty svg { visibility: hidden; }
.lp-row[data-parent] .lp-twisty { cursor: pointer; }
.lp-row[data-parent] .lp-twisty:hover { color: var(--uk-text); }

.lp-tag, .lp-name, .lp-text { font-family: var(--uk-mono); font-size: var(--uk-mono-size); }
.lp-tag { flex: none; }
.lp-name { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--uk-text-dim); }
.lp-comp {
  flex: none;
  padding: 0 6px;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-chip);
  color: var(--uk-accent);
  font-size: 12px;
  line-height: 20px;
}
.lp-text {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--uk-text-dim);
}

.lp-empty {
  margin: 0;
  padding: 24px;
  text-align: center;
  font-size: var(--uk-font-small);
  color: var(--uk-text-dim);
}
`;
