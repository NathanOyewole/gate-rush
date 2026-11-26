import { defineConfig } from 'vite';

export default defineConfig({
  base: '/gate-rush/',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
