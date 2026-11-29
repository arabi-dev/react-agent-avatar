import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Demo page, deployed to GitHub Pages. `base: './'` keeps asset URLs relative,
// so the page works under https://<user>.github.io/<repo>/.
export default defineConfig({
  root: 'demo',
  base: './',
  plugins: [react()],
  build: { outDir: '../demo-dist', emptyOutDir: true },
});
