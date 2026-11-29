import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  sourcemap: true,
  clean: true,
  external: ['react'],
  // The component uses hooks; mark it for React Server Components frameworks.
  banner: { js: '"use client";' },
});
