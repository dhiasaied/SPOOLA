import { defineConfig } from 'vitest/config';
import angular from '@analogjs/vite-plugin-angular';

const underTest = !!process.env['VITEST'];

export default defineConfig({
  base: './',
  resolve: { mainFields: ['module'], dedupe: ['three'] },
  // The unit tests cover pure logic (feed rules, ribbon shapes), which needs no Angular compiler.
  plugins: underTest ? [] : [angular({ liveReload: false })],
  server: { port: 5360, strictPort: true },
  preview: { port: 5360, strictPort: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 3 },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/, priority: 2 },
            { name: 'angular', test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
