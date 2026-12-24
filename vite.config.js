import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  esbuild: {
    drop: ['console', 'debugger']
  },
  build: {
    outDir: 'dist',
    target: 'es2020',
    minify: 'esbuild',
    cssMinify: true,
    sourcemap: false,
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  },
  server: {
    host: true,
    port: 5173
  }
});
