import { fileURLToPath } from 'node:url';
import { findProjectRoot } from '../core/project-root.util';

interface WebpackConfig {
  module: { rules: unknown[] };
}
interface Hooks {
  turbopack?: { rules?: Record<string, unknown> };
  webpack?: (config: WebpackConfig, options: { dev: boolean }) => WebpackConfig;
}

/** Wrap a resolved Next config in the phase callback, preserving its public type. */
export function withUkazka<T extends object>(
  config: T,
  phase: string,
  root = findProjectRoot(process.cwd()),
): T {
  if (phase !== 'phase-development-server') return config;
  const hooks = config as Hooks;
  const loaders = [
    { loader: fileURLToPath(new URL('./next-loader.cjs', import.meta.url)), options: { root } },
  ];
  const rules = { ...hooks.turbopack?.rules };
  for (const glob of ['*.js', '*.jsx', '*.tsx']) {
    const previous = rules[glob];
    const rule = { condition: { not: 'foreign' }, loaders };
    rules[glob] =
      previous === undefined ? rule : [...(Array.isArray(previous) ? previous : [previous]), rule];
  }
  return {
    ...config,
    turbopack: { ...hooks.turbopack, rules },
    webpack(input: WebpackConfig, options: { dev: boolean }) {
      const output = hooks.webpack?.(input, options) ?? input;
      if (options.dev)
        output.module.rules.push({
          test: /\.(?:jsx?|tsx)$/,
          exclude: /[\\/]node_modules[\\/]/,
          enforce: 'pre',
          use: loaders,
        });
      return output;
    },
  };
}
