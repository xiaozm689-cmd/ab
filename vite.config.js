import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Development build: readable output and source maps for fast debugging.
    minify: mode !== 'development',
    sourcemap: true
  }
}));
