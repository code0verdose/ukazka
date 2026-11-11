// Bundles the package: node entries (core, vite plugin, cli) and the browser overlay.
import { chmod, readFile, rm } from 'node:fs/promises';
import { build, context } from 'esbuild';

const watch = process.argv.includes('--watch');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const define = { __UKAZKA_VERSION__: JSON.stringify(pkg.version) };

/** @type {import('esbuild').BuildOptions} */
const nodeBundle = {
  entryPoints: { index: 'src/core/index.ts', vite: 'src/vite/index.ts', cli: 'src/cli/cli.ts' },
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: true,
  define,
  logLevel: 'info',
};

/** @type {import('esbuild').BuildOptions} */
const overlayBundle = {
  entryPoints: { overlay: 'src/overlay/main.ts' },
  outdir: 'dist',
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2020',
  minify: !watch,
  sourcemap: watch ? 'inline' : false,
  define,
  logLevel: 'info',
};

if (watch) {
  const contexts = await Promise.all([context(nodeBundle), context(overlayBundle)]);
  await Promise.all(contexts.map((ctx) => ctx.watch()));
} else {
  await rm(new URL('../dist', import.meta.url), { recursive: true, force: true });
  await Promise.all([build(nodeBundle), build(overlayBundle)]);
  await chmod(new URL('../dist/cli.js', import.meta.url), 0o755);
}
