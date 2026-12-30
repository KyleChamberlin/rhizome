import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const site = (file: string) => fileURLToPath(new URL(`./site/${file}`, import.meta.url));
export default defineConfig({
  root: site(''),
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2022',
    rolldownOptions: { input: [site('index.html'), site('beta.html'), site('fit.html'), site('supplies.html')] },
  },
  worker: { format: 'es' },
});
