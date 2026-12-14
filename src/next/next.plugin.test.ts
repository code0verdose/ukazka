import { expect, it, vi } from 'vitest';
import { withUkazka } from './next.plugin';
import { sourceLoader } from './source.loader';

const dev = 'phase-development-server';
it('leaves build and start untouched', () => {
  const config = { reactStrictMode: true };
  for (const phase of ['phase-production-build', 'phase-production-server'])
    expect(withUkazka(config, phase)).toBe(config);
});
it('preserves existing bundler hooks and adds the same loader to both', () => {
  const previous = { loaders: ['other'] };
  const webpack = vi.fn(() => ({ module: { rules: ['existing'] } }));
  const config = { webpack, turbopack: { rules: { '*.tsx': previous } } };
  const result = withUkazka(config, dev) as unknown as {
    turbopack: { rules: { '*.tsx': [unknown, { loaders: unknown[] }] } };
    webpack: (input: object, options: { dev: boolean }) => { module: { rules: unknown[] } };
  };
  const rules = result.turbopack.rules;
  expect(rules['*.tsx'][0]).toBe(previous);
  expect(config.turbopack.rules['*.tsx']).toBe(previous);
  const options = { dev: true };
  const compiled = result.webpack({}, options);
  expect(webpack).toHaveBeenCalledWith({}, options);
  expect(compiled.module.rules[0]).toBe('existing');
  expect(compiled.module.rules[1]).toMatchObject({
    enforce: 'pre',
    use: rules['*.tsx'][1].loaders,
  });
  expect(result.webpack({}, { dev: false }).module.rules).toEqual(['existing']);
});
it('marks project JSX with a relative source and map', () => {
  const callback = vi.fn();
  sourceLoader.call(
    { resourcePath: '/repo/app/page.tsx', getOptions: () => ({ root: '/repo' }), callback },
    'export default () => (\n  <main />)',
  );
  expect(callback).toHaveBeenCalledWith(
    null,
    expect.stringContaining('data-uk-src="app/page.tsx:2:3"'),
    expect.objectContaining({ sources: ['app/page.tsx'] }),
  );
});
it.each(['node_modules/pkg/x.jsx', '../other/page.js', 'app/empty.js'])(
  'passes through %s',
  (file) => {
    const code = file.includes('empty') ? 'export const x=1' : 'export default () => <main/>';
    const callback = vi.fn();
    sourceLoader.call(
      { resourcePath: `/repo/${file}`, getOptions: () => ({ root: '/repo' }), callback },
      code,
    );
    expect(callback).toHaveBeenCalledWith(null, code);
  },
);

it('extends loader arrays without mutating them and handles a missing webpack hook', () => {
  const existing = ['first', 'second'];
  const result = withUkazka({ turbopack: { rules: { '*.js': existing } } }, dev) as unknown as {
    turbopack: { rules: { '*.js': unknown[] } };
    webpack: (input: object, options: { dev: boolean }) => { module: { rules: unknown[] } };
  };
  expect(existing).toEqual(['first', 'second']);
  expect(result.turbopack.rules['*.js']).toEqual([
    ...existing,
    expect.objectContaining({ loaders: expect.any(Array) }),
  ]);
  const input = { module: { rules: [] } };
  expect(result.webpack(input, { dev: true })).toBe(input);
  expect(input.module.rules).toEqual([expect.objectContaining({ enforce: 'pre' })]);
});
