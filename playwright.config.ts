/**
 * End-to-end test configuration.
 * Tests run against the production build (`npm run build` first), served by `vite preview`.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

/** Dedicated port, so a running `npm run dev` or `npm run preview` is never tested by mistake. */
const PORT = 4329;
const BASE_URL = `http://127.0.0.1:${PORT}/experiments-of-the-world/`;
const isCI = Boolean(process.env.CI);

/**
 * Forces software WebGL (SwiftShader), so rendering is the same with or without a GPU,
 * on a developer machine and on GitHub Actions. The last flag keeps that emulated GPU for the 3D scene alone.
 * Without it Chromium also paints text and SVG on it, which makes the page itself slow. Real devices without a GPU
 * paint on the CPU too.
 */
const WEBGL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'];

/** Optional folder filled by scripts/setup-browser-libs.sh on machines that lack a system library. */
const LOCAL_LIBS = fileURLToPath(new URL('.work/browser-libs', import.meta.url));

/**
 * Returns the browser's environment, adding the local library folder when it exists.
 * Elsewhere (such as CI) the environment is passed through unchanged.
 */
function browserEnv(): Record<string, string | undefined> {
  if (!existsSync(LOCAL_LIBS)) return process.env;
  const paths = [LOCAL_LIBS, process.env.LD_LIBRARY_PATH].filter(Boolean);
  return { ...process.env, LD_LIBRARY_PATH: paths.join(':') };
}

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Drawing the scene in software already keeps several cores busy: a second page would only slow down both.
  workers: 1,
  timeout: 120_000,
  // Software rendering reaches only a few frames per second. Passing checks do not wait any longer.
  expect: { timeout: 30_000 },
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: WEBGL_ARGS, env: browserEnv() },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
        screen: { width: 390, height: 844 },
        // Pixel 7 uses 2.625. The tests work in CSS pixels, so 1 is enough and draws far fewer pixels.
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
