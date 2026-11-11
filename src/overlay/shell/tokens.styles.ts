import { SIZES } from './metrics.constant';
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
  --uk-bg: #1c1d21;
  --uk-bg-raised: #26272c;
  --uk-bg-sunken: #16171a;
  --uk-bg-hover: #30323a;
  --uk-border: #3a3c44;
  --uk-text: #f1f1f3;
  --uk-text-dim: #a4a7b0;
  --uk-accent: ${DEFAULT_ACCENT};
  --uk-on-accent: #ffffff;
  --uk-accent-3: color-mix(in srgb, var(--uk-accent) 3%, transparent);
  --uk-accent-8: color-mix(in srgb, var(--uk-accent) 8%, transparent);
  --uk-accent-14: color-mix(in srgb, var(--uk-accent) 14%, transparent);
  --uk-accent-16: color-mix(in srgb, var(--uk-accent) 16%, transparent);
  --uk-accent-35: color-mix(in srgb, var(--uk-accent) 35%, transparent);
  --uk-accent-40: color-mix(in srgb, var(--uk-accent) 40%, transparent);
  --uk-radius-panel: 12px;
  --uk-radius-control: 8px;
  --uk-radius-chip: 6px;
  --uk-shadow: 0 1px 2px rgba(0, 0, 0, 0.24), 0 12px 32px rgba(0, 0, 0, 0.32);
  --uk-font: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  --uk-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
  --uk-font-size: ${SIZES.fontBase}px;
  --uk-font-small: ${SIZES.fontSmall}px;
  --uk-mono-size: ${SIZES.fontMono}px;
  --uk-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  font: 400 var(--uk-font-size)/1.45 var(--uk-font);
  color: var(--uk-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

*, *::before, *::after { box-sizing: border-box; }

* {
  scrollbar-width: thin;
  scrollbar-color: var(--uk-border) transparent;
}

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
  display: grid;
  place-items: center;
  line-height: 0;
  width: ${SIZES.toolButton}px;
  height: ${SIZES.toolButton}px;
  border-radius: var(--uk-radius-control);
  color: var(--uk-text-dim);
  transition:
    background-color 120ms var(--uk-ease),
    color 120ms var(--uk-ease),
    transform 120ms var(--uk-ease);
}
.uk-icon-slot {
  display: grid;
  place-items: center;
  line-height: 0;
}
.uk-iconbtn:hover { background: var(--uk-bg-hover); color: var(--uk-text); }
.uk-iconbtn:active { transform: scale(0.97); }
.uk-iconbtn[aria-pressed='true'] { background: var(--uk-accent); color: var(--uk-on-accent); }

button:focus-visible {
  outline: 2px solid var(--uk-accent);
  outline-offset: 1px;
}

.uk-kbd {
  font: 500 12px/1 var(--uk-mono);
  padding: 3px 6px;
  border: 1px solid var(--uk-border);
  border-radius: var(--uk-radius-chip);
  color: var(--uk-text-dim);
}

.uk-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: ${SIZES.chipHeight}px;
  padding: 0 ${SIZES.chipPaddingX}px;
  border-radius: var(--uk-radius-chip);
  background: var(--uk-bg);
  border: 1px solid var(--uk-border);
  color: var(--uk-text);
  white-space: nowrap;
}
.uk-chip .uk-mono, .uk-mono { font-family: var(--uk-mono); font-size: var(--uk-mono-size); }
.uk-dim { color: var(--uk-text-dim); }

.uk-tip {
  position: absolute;
  left: 0;
  top: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: ${SIZES.tipPaddingY}px ${SIZES.tipPaddingX}px;
  font-size: var(--uk-font-small);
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
