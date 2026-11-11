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

export const NOTES_CSS = `${WINDOW_CSS}${COMPOSER_CSS}`;
