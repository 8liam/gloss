import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { allowedHosts: ['.ts.net'] },
  preview: { allowedHosts: ['.ts.net'] },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Keep @license headers (Apache-2.0 requirement for @unsurf/cs-movement).
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), 'ui-lab': resolve(import.meta.dirname, 'ui-lab.html') },
      output: { manualChunks: undefined },
    },
  },
  esbuild: { legalComments: 'inline' },
});
