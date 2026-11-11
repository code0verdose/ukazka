import { DEFAULT_IDLE_OPACITY, MAX_IDLE_OPACITY, MIN_IDLE_OPACITY } from './shell.constant';

/**
 * The resting opacity from a `data-idle-opacity` attribute or an option. A number from 0.2 to 1;
 * anything else (missing, empty, text, out of range) means the default.
 */
export function parseIdleOpacity(raw: string | number | undefined): number {
  const text = typeof raw === 'string' ? raw.trim() : raw;
  if (text === undefined || text === '') return DEFAULT_IDLE_OPACITY;
  const value = Number(text);
  if (!Number.isFinite(value)) return DEFAULT_IDLE_OPACITY;
  return value >= MIN_IDLE_OPACITY && value <= MAX_IDLE_OPACITY ? value : DEFAULT_IDLE_OPACITY;
}
