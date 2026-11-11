import { idleCss } from '../shell/idle.styles';
import { SIZES } from '../shell/metrics.constant';
import { IDLE_FADE_MS } from '../shell/shell.constant';

export const PANEL_WIDTH = SIZES.notesPanelWidth;

const PAD = SIZES.windowPadding;

const WINDOW_CSS = `
.win {
  position: absolute;
  left: 0;
  top: 0;
  /* The free area: the window minus the strip at the bottom, with the placement margin. */
  max-height: calc(100vh - var(--uk-inset-bottom, 0px) - 16px);
  pointer-events: auto;
  outline: none;
}
.win-card {
  display: flex;
  flex-direction: column;
  max-height: inherit;
  background: var(--uk-bg-raised);
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-panel);
  box-shadow: var(--uk-shadow);
  animation: uk-appear 140ms var(--uk-ease) both;
}
@keyframes uk-appear {
  from { opacity: 0; translate: 0 4px; }
  to { opacity: 1; translate: 0 0; }
}

.win-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 0 ${PAD}px;
  min-width: 0;
}
.win-title { font-weight: 600; flex: none; }
.win-chip { min-width: 0; flex: 0 1 auto; overflow: hidden; }
.win-chip-name { flex: none; color: var(--uk-accent); }
.win-chip-place { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.win-close {
  margin-left: auto;
  flex: none;
  width: ${SIZES.closeWindow}px;
  height: ${SIZES.closeWindow}px;
}
`;

const COMPOSER_CSS = `
.cmp { display: flex; flex-direction: column; gap: 12px; padding: 12px ${PAD}px ${PAD}px; }
.cmp-field {
  display: block;
  width: 100%;
  min-height: ${SIZES.fieldMinHeight}px;
  max-height: 200px;
  resize: none;
  field-sizing: content;
  padding: 10px 12px;
  font: inherit;
  color: var(--uk-text);
  background: var(--uk-bg-sunken);
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.cmp-field::placeholder { color: var(--uk-text-dim); }
.cmp-field:focus-visible { outline: 2px solid var(--uk-accent); outline-offset: -1px; }

.cmp-tray { display: flex; flex-wrap: wrap; gap: 8px; }
.cmp-tray[hidden], .cmp-msg[hidden] { display: none; }
.cmp-thumb { position: relative; width: 64px; height: 64px; }
.cmp-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.cmp-thumb-remove {
  position: absolute;
  top: -7px;
  right: -7px;
  width: 20px;
  height: 20px;
  border-radius: 10px;
  line-height: 18px;
  text-align: center;
  background: var(--uk-bg-hover);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
}

.cmp-msg { margin: 0; color: var(--uk-text); font-size: var(--uk-font-small); }
.cmp-msg[role='alert'] { color: #ff8a8a; }
.cmp-actions { display: flex; justify-content: flex-end; gap: 8px; }

/* Secondary button: transparent with a border. Primary (send, data-primary): filled with the accent. */
.cmp-send, .cmp-cancel, .act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: ${SIZES.buttonHeight}px;
  padding: 0 ${SIZES.buttonPaddingX}px;
  font-size: var(--uk-font-small);
  font-weight: 500;
  white-space: nowrap;
  border-radius: var(--uk-radius-control);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
  background: transparent;
  transition:
    background-color 120ms var(--uk-ease),
    filter 120ms var(--uk-ease),
    transform 120ms var(--uk-ease);
}
.cmp-send:hover, .cmp-cancel:hover, .act:hover { background: var(--uk-bg-hover); }
.cmp-send:active, .cmp-cancel:active, .act:active { transform: scale(0.97); }
.cmp-send, .act[data-primary] {
  background: var(--uk-accent);
  border-color: var(--uk-accent);
  color: var(--uk-on-accent);
}
.cmp-send:hover, .act[data-primary]:hover { background: var(--uk-accent); filter: brightness(1.1); }
.cmp-send:disabled { opacity: 0.6; cursor: default; }
.cmp-send:disabled:active { transform: none; }
`;

const PIN_CSS = `
.pin {
  position: absolute;
  left: 0;
  top: 0;
  width: ${SIZES.pin}px;
  height: ${SIZES.pin}px;
  border-radius: ${SIZES.pin / 2}px;
  pointer-events: auto;
}
.pin[hidden] { display: none; }
.pin-face {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: ${SIZES.pin / 2}px;
  font: 600 ${SIZES.pinFont}px/1 var(--uk-font);
  background: var(--uk-accent);
  color: var(--uk-on-accent);
  border: 1.5px solid var(--uk-accent);
  outline: 1px solid rgba(255, 255, 255, 0.6);
  animation: uk-appear 140ms var(--uk-ease) both;
}
.pin[data-status='question'] .pin-face,
.pin[data-status='review'] .pin-face {
  background: var(--uk-bg);
  color: var(--uk-accent);
}
.pin-ring {
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 2px solid transparent;
  border-top-color: var(--uk-accent);
  border-right-color: var(--uk-accent-40);
  animation: uk-spin 900ms linear infinite;
}
@keyframes uk-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .pin-ring { animation: none; }
}
`;

const THREAD_CSS = `
.win-status { display: flex; align-items: center; gap: 8px; padding: 12px ${PAD}px 0; }
.win-missing { color: var(--uk-text-dim); font-size: var(--uk-font-small); }
.st { display: inline-flex; align-items: center; gap: 8px; min-width: 0; font-size: var(--uk-font-small); }
.st-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  font-weight: 700;
  color: var(--uk-accent);
}
.st[data-status='done'] .st-icon, .st[data-status='dismissed'] .st-icon { color: var(--uk-text-dim); }
.st[data-status='open'] .st-icon::before,
.st[data-status='in_progress'] .st-icon::before {
  content: '';
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--uk-accent);
}
.st[data-status='in_progress'] .st-icon::before { background: none; border: 2px solid var(--uk-accent); }

.win-body { min-height: 0; max-height: 320px; overflow: auto; padding: 12px ${PAD}px; }
.thread { display: flex; flex-direction: column; gap: 12px; }
/* The developer's message has no card; the agent's is a card with an accent bar on the left. */
.msg[data-author='agent'] {
  padding: 10px 12px;
  background: var(--uk-bg-raised);
  border: 1px solid var(--uk-border);
  border-left: 2px solid var(--uk-accent);
  border-radius: var(--uk-radius-control);
}
.msg-head { display: flex; align-items: baseline; gap: 8px; font-size: var(--uk-font-small); }
.msg-head time { margin-left: auto; }
.msg-text { margin: 4px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.msg-images { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.msg-images img {
  display: block;
  width: 80px;
  height: 80px;
  object-fit: cover;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.msg-files { margin-top: 8px; font-size: var(--uk-font-small); }
.file-item { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.win-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 12px ${PAD}px ${PAD}px; }
.win-actions .cmp { flex: 1; padding: 0; }
.win-card > .cmp-msg { padding: 0 ${PAD}px; }
`;

const PANEL_CSS = `
.np {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: ${PANEL_WIDTH}px;
  display: flex;
  flex-direction: column;
  background: var(--uk-bg);
  border-left: 1px solid var(--uk-border);
  pointer-events: auto;
  transform: translateX(100%);
  visibility: hidden;
  transition:
    transform 180ms var(--uk-ease),
    opacity ${IDLE_FADE_MS}ms var(--uk-ease),
    visibility 0s linear 180ms;
}
.np[data-open='true'] {
  transform: none;
  visibility: visible;
  transition:
    transform 180ms var(--uk-ease),
    opacity ${IDLE_FADE_MS}ms var(--uk-ease),
    visibility 0s;
}
${idleCss('.np')}
.np [hidden] { display: none !important; }

.np-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  height: ${SIZES.panelHeadHeight}px;
  padding: 0 6px 0 ${PAD}px;
}
.np-title { margin: 0; font: 600 var(--uk-font-size)/1.45 var(--uk-font); }
.np-offline { color: #ffb86b; font-size: var(--uk-font-small); }
.np-close { margin-left: auto; width: ${SIZES.closePanel}px; height: ${SIZES.closePanel}px; }

.np-tabs { flex: none; display: flex; gap: 4px; padding: 0 12px; border-bottom: 1px solid var(--uk-border); }
.np-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: ${SIZES.notesTabHeight}px;
  padding: 0 8px;
  font-size: var(--uk-font-small);
  color: var(--uk-text-dim);
  border-bottom: 2px solid transparent;
  transition: color 120ms var(--uk-ease);
}
.np-tab:hover { color: var(--uk-text); }
.np-tab[aria-selected='true'] { color: var(--uk-text); border-bottom-color: var(--uk-accent); }

.np-view { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.np-state { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 24px ${PAD}px; }
.np-state-text { margin: 0; }
.np-empty { margin: 0; padding: 24px; text-align: center; font-size: var(--uk-font-small); color: var(--uk-text-dim); }

.np-skeleton-row {
  height: 60px;
  margin: 8px ${PAD}px;
  border-radius: var(--uk-radius-control);
  background: var(--uk-bg-hover);
  animation: uk-pulse 1.2s ease-in-out infinite;
}
@keyframes uk-pulse { 50% { opacity: 0.5; } }

.row-item { border-bottom: 1px solid var(--uk-border); }
.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  padding: ${SIZES.noteRowPaddingY}px ${SIZES.noteRowPaddingX}px;
  text-align: left;
  transition: background-color 120ms var(--uk-ease);
}
.row:hover { background: var(--uk-bg-hover); }
.row-id { flex: none; min-width: 32px; color: var(--uk-text-dim); }
.row-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.row-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font-size: var(--uk-font-small); }
.row-anchor, .row-page { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row-missing {
  width: fit-content;
  margin-top: 2px;
  padding: 1px 8px;
  border: 1px dashed var(--uk-border);
  border-radius: var(--uk-radius-chip);
  font-size: var(--uk-font-small);
  color: var(--uk-text-dim);
}
.row-answer {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 ${SIZES.noteRowPaddingX}px ${SIZES.noteRowPaddingY}px calc(${SIZES.noteRowPaddingX}px + 32px + 8px);
}
.row-answer-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.row-files { font-size: var(--uk-font-small); }
`;

export const NOTES_CSS = `${WINDOW_CSS}${COMPOSER_CSS}${PIN_CSS}${THREAD_CSS}${PANEL_CSS}`;
