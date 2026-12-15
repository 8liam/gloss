import { fileURLToPath } from 'node:url';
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
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        'audio-lab': fileURLToPath(new URL('./audio-lab.html', import.meta.url)),
        'ui-lab': fileURLToPath(new URL('./ui-lab.html', import.meta.url)),
        showcase: fileURLToPath(new URL('./showcase.html', import.meta.url)),
      },
      output: {
        // three is large and changes rarely: its own vendor chunk caches across app releases.
        manualChunks(id: string): string | undefined {
          return id.includes('/node_modules/three/') ? 'three' : undefined;
        },
      },
    },
  },
  esbuild: { legalComments: 'inline' },
});
