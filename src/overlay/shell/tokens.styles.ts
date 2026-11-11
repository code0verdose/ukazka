import { DEFAULT_ACCENT } from './shell.constant';

/**
 * Design tokens and primitives (icon button, kbd hint, chip, tooltip). Colors derived from the
 * accent use color-mix so one option recolors everything.
 */
export const TOKENS_CSS = `
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: block;
  overflow: hidden;
  pointer-events: none;
  --uk-bg: #1b1c1f;
  --uk-bg-raised: #232428;
  --uk-bg-hover: #2c2d32;
  --uk-border: #34363b;
  --uk-text: #ececee;
  --uk-text-dim: #9a9ca3;
  --uk-accent: ${DEFAULT_ACCENT};
  --uk-on-accent: #ffffff;
  --uk-accent-3: color-mix(in srgb, var(--uk-accent) 3%, transparent);
  --uk-accent-8: color-mix(in srgb, var(--uk-accent) 8%, transparent);
  --uk-accent-14: color-mix(in srgb, var(--uk-accent) 14%, transparent);
  --uk-accent-16: color-mix(in srgb, var(--uk-accent) 16%, transparent);
  --uk-accent-35: color-mix(in srgb, var(--uk-accent) 35%, transparent);
  --uk-accent-40: color-mix(in srgb, var(--uk-accent) 40%, transparent);
  --uk-radius-panel: 8px;
  --uk-radius-control: 6px;
  --uk-radius-chip: 4px;
  --uk-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  --uk-font: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  --uk-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
  --uk-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  font: 400 12px/1.4 var(--uk-font);
  color: var(--uk-text);
  -webkit-font-smoothing: antialiased;
}

*, *::before, *::after { box-sizing: border-box; }

.layer { position: absolute; inset: 0; pointer-events: none; }

button {
  font: inherit;
  color: inherit;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

ol, ul { list-style: none; margin: 0; padding: 0; }

.uk-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.uk-iconbtn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--uk-radius-control);
  color: var(--uk-text-dim);
}
.uk-iconbtn:hover { background: var(--uk-bg-hover); color: var(--uk-text); }
.uk-iconbtn[aria-pressed='true'] { background: var(--uk-accent); color: var(--uk-on-accent); }

button:focus-visible {
  outline: 2px solid var(--uk-accent);
  outline-offset: 1px;
}

.uk-kbd {
  font: 500 11px/1 var(--uk-mono);
  padding: 2px 5px;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-chip);
  color: var(--uk-text-dim);
}

.uk-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 7px;
  border-radius: var(--uk-radius-chip);
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
  white-space: nowrap;
}
.uk-chip .uk-mono, .uk-mono { font-family: var(--uk-mono); }
.uk-dim { color: var(--uk-text-dim); }

.uk-tip {
  position: absolute;
  left: 0;
  top: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-radius: var(--uk-radius-control);
  background: var(--uk-bg-raised);
  border: 1px solid var(--uk-border);
  box-shadow: var(--uk-shadow);
  white-space: nowrap;
  pointer-events: none;
}
.uk-tip[hidden] { display: none; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0ms !important;
    animation-duration: 0ms !important;
  }
}
`;
