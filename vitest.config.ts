import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __UKAZKA_VERSION__: JSON.stringify('0.0.0-test') },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.test-helpers.ts',
        'src/**/*.fixture.ts',
        'src/**/*.types.ts',
        'src/**/index.ts',
        'src/globals.d.ts',
      ],
    },
  },
});
