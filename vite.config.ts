/**
 * Build, dev-server and unit-test configuration.
 * The site is served from a GitHub Pages project path, so every asset URL must start with BASE_PATH.
 */
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

/** Public path of the site on GitHub Pages. */
const BASE_PATH = '/experiments-of-the-world/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [react()],
  // Listed by hand so the dev server prepares them at start and never reloads when a page first imports one of them.
  optimizeDeps: {
    entries: ['index.html'],
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'three',
      '@react-three/fiber',
      '@react-three/drei',
    ],
  },
  server: { watch: { ignored: ['**/.work/shots/**', '**/.work/slots/**', '**/test-results/**', '**/playwright-report/**'] } },
  // Three.js alone is about 900 kB before gzip and the scene adds to it. Both load lazily, so only warn well above that.
  build: { chunkSizeWarningLimit: 1600 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
    exclude: [...configDefaults.exclude, '.work/**'],
    setupFiles: ['tests/unit/setup.ts'],
    restoreMocks: true,
    testTimeout: 20_000,
  },
});
