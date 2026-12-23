import { defineConfig, devices } from '@playwright/test';

const LOCAL = 'http://127.0.0.1:4317/rhizome/';
const ENGINES = {
  chromium: devices['Desktop Chrome'],
  webkit: devices['Desktop Safari'],
  firefox: devices['Desktop Firefox'],
};
const { CI, DRAW_SLOWLY, SITE } = process.env;
const engine = Object.entries(ENGINES).find(([name]) => name === (process.env.BROWSER_ENGINE ?? 'chromium'));
if (!engine) throw new Error(`BROWSER_ENGINE is not one of ${Object.keys(ENGINES)}`);
const [name, device] = engine;
const hasGraphicsCard = process.platform === 'darwin' && !CI && !DRAW_SLOWLY;
const onTheCard = hasGraphicsCard && name === 'chromium';
const drawing = {
  workers: SITE ? 3 : hasGraphicsCard ? 4 : 2,
  launchOptions: onTheCard ? { args: ['--use-angle=metal', '--enable-gpu'] } : {},
};

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: true,
  forbidOnly: Boolean(CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...device,
    baseURL: SITE ?? LOCAL,
    trace: 'retain-on-failure',
    launchOptions: drawing.launchOptions,
  },
  projects: [
    {
      name: 'app',
      testIgnore: 'beta.spec.ts',
    },
    {
      name: 'beta',
      testMatch: 'beta.spec.ts',
      workers: drawing.workers,
    },
  ],
  ...(!SITE && {
    webServer: {
      command: 'pnpm exec vite preview --host 127.0.0.1 --strictPort --bypass-lock --port 4317 --base /rhizome/',
      url: LOCAL,
      reuseExistingServer: false,
    },
  }),
});
