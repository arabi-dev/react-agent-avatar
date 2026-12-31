import { defineConfig } from 'tsup';

export default defineConfig({
  // `3d` is a separate entry so the 2D avatar never loads three.js.
  entry: { index: 'src/index.ts', '3d': 'src/3d/index.ts' },
  format: ['esm', 'cjs'],
  sourcemap: true,
  clean: true,
  external: ['react', 'three', '@react-three/fiber'],
  // The components use hooks; mark them for React Server Components frameworks.
  banner: { js: '"use client";' },
});
