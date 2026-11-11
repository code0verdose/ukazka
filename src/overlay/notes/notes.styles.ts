export const PANEL_WIDTH = 340;

const WINDOW_CSS = `
.win {
  position: absolute;
  left: 0;
  top: 0;
  max-height: calc(100vh - 16px);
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
  padding: 8px 8px 0 12px;
  min-width: 0;
}
.win-title { font-weight: 600; flex: none; }
.win-chip { min-width: 0; flex: 0 1 auto; overflow: hidden; }
.win-chip-name { flex: none; color: var(--uk-accent); }
.win-chip-place { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.win-close { margin-left: auto; flex: none; width: 24px; height: 24px; }
`;

const COMPOSER_CSS = `
.cmp { display: flex; flex-direction: column; gap: 8px; padding: 8px 12px 12px; }
.cmp-field {
  display: block;
  width: 100%;
  min-height: 60px;
  max-height: 160px;
  resize: none;
  field-sizing: content;
  padding: 8px;
  font: inherit;
  color: var(--uk-text);
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.cmp-field::placeholder { color: var(--uk-text-dim); }
.cmp-field:focus-visible { outline: 2px solid var(--uk-accent); outline-offset: -1px; }

.cmp-tray { display: flex; flex-wrap: wrap; gap: 6px; }
.cmp-tray[hidden], .cmp-msg[hidden] { display: none; }
.cmp-thumb { position: relative; width: 56px; height: 56px; }
.cmp-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.cmp-thumb-remove {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 18px;
  height: 18px;
  border-radius: 9px;
  line-height: 16px;
  text-align: center;
  background: var(--uk-bg-hover);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
}

.cmp-msg { margin: 0; color: var(--uk-text); }
.cmp-msg[role='alert'] { color: #ff8a8a; }
.cmp-actions { display: flex; justify-content: flex-end; gap: 8px; }

.cmp-send, .cmp-cancel, .act {
  height: 28px;
  padding: 0 12px;
  border-radius: var(--uk-radius-control);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
  background: var(--uk-bg);
}
.cmp-send:hover, .cmp-cancel:hover, .act:hover { background: var(--uk-bg-hover); }
.cmp-send, .act[data-primary] {
  background: var(--uk-accent);
  border-color: var(--uk-accent);
  color: var(--uk-on-accent);
}
.cmp-send:hover, .act[data-primary]:hover { background: var(--uk-accent); filter: brightness(1.1); }
.cmp-send:disabled { opacity: 0.6; cursor: default; }
`;

const PIN_CSS = `
.pin {
  position: absolute;
  left: 0;
  top: 0;
  width: 22px;
  height: 22px;
  border-radius: 11px;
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
  border-radius: 11px;
  font: 600 11px/1 var(--uk-font);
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
  inset: -5px;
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
.win-status { display: flex; align-items: center; gap: 8px; padding: 8px 12px 0; }
.win-missing { color: var(--uk-text-dim); }
.st { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.st-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 14px;
  height: 14px;
  font-weight: 700;
  color: var(--uk-accent);
}
.st[data-status='done'] .st-icon, .st[data-status='dismissed'] .st-icon { color: var(--uk-text-dim); }
.st[data-status='open'] .st-icon::before,
.st[data-status='in_progress'] .st-icon::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--uk-accent);
}
.st[data-status='in_progress'] .st-icon::before { background: none; border: 2px solid var(--uk-accent); }

.win-body { min-height: 0; max-height: 280px; overflow: auto; padding: 8px 12px; }
.thread { display: flex; flex-direction: column; gap: 10px; }
.msg[data-author='agent'] { padding-left: 8px; border-left: 2px solid var(--uk-accent); }
.msg-head { display: flex; align-items: baseline; gap: 6px; }
.msg-head time { margin-left: auto; }
.msg-text { margin: 2px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.msg-images { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.msg-images img {
  display: block;
  width: 72px;
  height: 72px;
  object-fit: cover;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-control);
}
.msg-files { margin-top: 6px; }
.msg-files li { overflow-wrap: anywhere; }

.win-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 8px 12px 12px; }
.win-actions .cmp { flex: 1; padding: 0; }
.win-card > .cmp-msg { padding: 0 12px; }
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
  transition: transform 180ms var(--uk-ease), visibility 0s linear 180ms;
}
.np[data-open='true'] {
  transform: none;
  visibility: visible;
  transition: transform 180ms var(--uk-ease), visibility 0s;
}
.np [hidden] { display: none !important; }

.np-head { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 12px; }
.np-title { margin: 0; font: 600 13px/1.4 var(--uk-font); }
.np-offline { color: #ffb86b; }
.np-close { margin-left: auto; }

.np-tabs { display: flex; gap: 4px; padding: 0 8px; border-bottom: 1px solid var(--uk-border); }
.np-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 8px;
  color: var(--uk-text-dim);
  border-bottom: 2px solid transparent;
}
.np-tab:hover { color: var(--uk-text); }
.np-tab[aria-selected='true'] { color: var(--uk-text); border-bottom-color: var(--uk-accent); }

.np-view { flex: 1; min-height: 0; overflow: auto; }
.np-state { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 16px 12px; }
.np-state-text { margin: 0; }
.np-empty { margin: 0; padding: 16px 12px; color: var(--uk-text-dim); }

.np-skeleton-row {
  height: 52px;
  margin: 8px 12px;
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
  padding: 8px 12px;
  text-align: left;
}
.row:hover { background: var(--uk-bg-hover); }
.row-id { flex: none; min-width: 28px; color: var(--uk-text-dim); }
.row-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.row-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
.row-anchor, .row-page { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row-missing {
  width: fit-content;
  margin-top: 2px;
  padding: 1px 6px;
  border: 1px dashed var(--uk-border);
  border-radius: var(--uk-radius-chip);
  color: var(--uk-text-dim);
}
.row-answer { display: flex; flex-direction: column; gap: 2px; padding: 0 12px 8px 48px; }
.row-answer-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.row-files { overflow-wrap: anywhere; }
`;

export const NOTES_CSS = `${WINDOW_CSS}${COMPOSER_CSS}${PIN_CSS}${THREAD_CSS}${PANEL_CSS}`;
