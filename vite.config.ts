import { modelPlugin } from "./scripts/published-model.mjs";
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Stable asset filenames prevent a stale, cached GitHub Pages index.html
 * from pointing to deleted hash-named bundles during rapid deployments.
 */
export default defineConfig(({ command }) => ({
  plugins: [react(), modelPlugin()],
  base: command === 'build' ? '/tusjskolen/' : '/',
  build: {
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
}));
