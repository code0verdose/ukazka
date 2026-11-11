import type { Plugin } from 'vite';

export interface UkazkaViteOptions {
  /** Project root. Defaults to the nearest directory with `.git` above the Vite root. */
  root?: string;
}

/** Vite plugin, active on the dev server only. Placeholder until EPIC-005. */
export function ukazka(_options: UkazkaViteOptions = {}): Plugin {
  return { name: 'ukazka', apply: 'serve' };
}
