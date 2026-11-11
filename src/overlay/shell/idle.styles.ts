import { DEFAULT_IDLE_OPACITY } from './shell.constant';

/**
 * Resting translucency of one element: it dims to `--uk-idle-opacity` and turns solid under the
 * pointer, with keyboard focus inside (`:focus-visible`, so a mouse click that leaves focus on a
 * button does not keep it solid) and while it is dragged. The element adds `opacity` to its own
 * `transition`; under `prefers-reduced-motion` the global rule makes it instant.
 */
export function idleCss(selector: string): string {
  return `${selector} { opacity: var(--uk-idle-opacity, ${DEFAULT_IDLE_OPACITY}); }
${selector}:hover,
${selector}:has(:focus-visible),
${selector}[data-dragging] { opacity: 1; }`;
}
