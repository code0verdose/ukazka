// Bundles the package: node entries (core, vite plugin, cli) and the browser overlay.
import { chmod, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build, context } from 'esbuild';

const watch = process.argv.includes('--watch');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const define = { __UKAZKA_VERSION__: JSON.stringify(pkg.version) };

/** @type {import('esbuild').BuildOptions} */
const nodeBundle = {
  entryPoints: {
    index: 'src/core/index.ts',
    vite: 'src/vite/index.ts',
    next: 'src/next/index.ts',
    cli: 'src/cli/cli.ts',
  },
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: true,
  metafile: true,
  define,
  logLevel: 'info',
};

/** @type {import('esbuild').BuildOptions} */
const loaderBundle = {
  ...nodeBundle,
  entryPoints: { 'next-loader': 'src/next/source.loader.ts' },
  format: 'cjs',
  outExtension: { '.js': '.cjs' },
  footer: { js: 'module.exports = module.exports.sourceLoader;' },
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
  metafile: true,
  define,
  logLevel: 'info',
};

/** Root directories of the third-party packages that ended up inside the bundles. */
function bundledPackages(metafiles) {
  const roots = new Set();
  for (const metafile of metafiles) {
    for (const input of Object.keys(metafile.inputs)) {
      const match = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(input);
      if (match) roots.add(match[1]);
    }
  }
  return [...roots].sort();
}

/** The bundles carry third-party code, so their license texts ship next to them. */
async function writeNotices(metafiles) {
  const sections = [];
  for (const root of bundledPackages(metafiles)) {
    const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
    const licenseFile = (await readdir(root)).find((name) => /^licen[cs]e(\.|$)/i.test(name));
    if (!licenseFile) throw new Error(`build: no license file in ${root}`);
    const text = await readFile(join(root, licenseFile), 'utf8');
    sections.push(
      `${manifest.name}@${manifest.version} (${manifest.license})\n${'-'.repeat(60)}\n${text.trim()}\n`,
    );
  }
  const header = 'This package bundles the following third-party software.\n';
  await writeFile(
    new URL('../dist/THIRD-PARTY-NOTICES.txt', import.meta.url),
    [header, ...sections].join('\n'),
  );
}

if (watch) {
  const contexts = await Promise.all([
    context(nodeBundle),
    context(loaderBundle),
    context(overlayBundle),
  ]);
  await Promise.all(contexts.map((ctx) => ctx.watch()));
} else {
  await rm(new URL('../dist', import.meta.url), { recursive: true, force: true });
  const results = await Promise.all([build(nodeBundle), build(loaderBundle), build(overlayBundle)]);
  await writeNotices(results.map((result) => result.metafile));
  await chmod(new URL('../dist/cli.js', import.meta.url), 0o755);
}
