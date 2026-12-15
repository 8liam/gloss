import { defineConfig } from 'vite';

/**
 * Node bundle of the terminal front end: dist/terminal/gloss.mjs. Runs after
 * the browser build (which empties dist/). Dependencies stay external and
 * install with the package, so no TypeScript runs inside node_modules.
 */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: 'src/terminal-main.ts',
    outDir: 'dist/terminal',
    emptyOutDir: true,
    target: 'node24',
    sourcemap: false,
    minify: false,
    rollupOptions: {
      output: { format: 'es', entryFileNames: 'gloss.mjs' },
    },
  },
  esbuild: { legalComments: 'inline' },
});
