import { idleCss } from '../shell/idle.styles';
import { SIZES } from '../shell/metrics.constant';
import { IDLE_FADE_MS } from '../shell/shell.constant';

export const CRUMBS_HEIGHT = SIZES.crumbsHeight;

export const INSPECT_CSS = `
.hl-part {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  pointer-events: none;
}
.hl-part[hidden], .hl-chip[hidden] { display: none; }

/* Only a change of target glides; scrolling and layout shifts are applied at once. */
.hl[data-anim='on'] .hl-animated,
.hl[data-anim='on'] .hl-chip {
  transition:
    transform 110ms var(--uk-ease),
    width 110ms var(--uk-ease),
    height 110ms var(--uk-ease),
    border-width 110ms var(--uk-ease);
}

.hl-parent { border: 1px dashed var(--uk-accent-40); }

/* The block spans the outer edge of the margin zone; its borders are the margins and are hatched. */
.hl-margin {
  border-style: solid;
  border-color: transparent;
  background: repeating-linear-gradient(135deg, var(--uk-accent-14) 0 1px, transparent 1px 5px);
  background-origin: border-box;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

.hl-box {
  border: 1.5px solid var(--uk-accent);
  outline: 1px solid rgba(255, 255, 255, 0.6);
  background: var(--uk-accent-8);
}

/* The block spans the inner edge of the border; its borders are the paddings and are filled. */
.hl-padding {
  border-style: solid;
  border-color: var(--uk-accent-16);
}

.hl-selected {
  border: 2px solid var(--uk-accent);
  outline: 1px solid rgba(255, 255, 255, 0.6);
}

.hl-chip {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}
.uk-chip .hl-comp { color: var(--uk-accent); }

.crumbs {
  position: absolute;
  left: var(--uk-inset-left, 0px);
  right: var(--uk-inset-right, 0px);
  bottom: 0;
  height: ${CRUMBS_HEIGHT}px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  overflow: hidden;
  font-size: var(--uk-font-small);
  background: var(--uk-bg);
  border-top: 1px solid var(--uk-border);
  pointer-events: auto;
  transition: opacity ${IDLE_FADE_MS}ms var(--uk-ease);
}
${idleCss('.crumbs')}
.crumbs[data-empty] { visibility: hidden; }
.crumbs ol { display: flex; align-items: center; min-width: 0; white-space: nowrap; }
.crumbs li { display: flex; align-items: center; flex: none; }
.crumbs li + li::before {
  content: '\\203A' / '';
  padding: 0 4px;
  color: var(--uk-text-dim);
}
.crumbs li.gap { color: var(--uk-text-dim); }
.crumb {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: ${SIZES.crumbPaddingY}px ${SIZES.crumbPaddingX}px;
  line-height: 18px;
  border-radius: var(--uk-radius-chip);
  color: var(--uk-text-dim);
  transition: background-color 120ms var(--uk-ease), color 120ms var(--uk-ease);
}
.crumb:active { transform: scale(0.97); }
.crumb:hover { background: var(--uk-bg-hover); color: var(--uk-text); }
.crumb[aria-current='true'] { color: var(--uk-text); background: var(--uk-bg-hover); }
.crumb[data-deeper] { opacity: 0.6; }
.crumb .hl-comp { color: var(--uk-accent); }
`;
