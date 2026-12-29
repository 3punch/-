import { defineConfig } from 'vite';

// base نسبی تا انتشار استاتیک روی GitHub Pages در هر زیرمسیری کار کند.
// dev روی 0.0.0.0 و با allowedHosts باز است تا پیش‌نمایش بیرونی کار کند.
export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
