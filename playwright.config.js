import { defineConfig, devices } from '@playwright/test';

const HOME = 'http://127.0.0.1:4317/rhizome/';
const hasGraphicsCard = process.platform === 'darwin' && !process.env.CI;
const drawing = hasGraphicsCard
  ? { workers: 4, launchOptions: { args: ['--use-angle=metal', '--enable-gpu'] } }
  : { workers: 2, launchOptions: {} };

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: HOME,
    trace: 'retain-on-failure',
    launchOptions: drawing.launchOptions,
  },
  projects: [
    {
      name: 'app',
      testIgnore: 'beta.spec.js',
    },
    {
      name: 'beta',
      testMatch: 'beta.spec.js',
      workers: drawing.workers,
    },
  ],
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --strictPort --bypass-lock --port 4317 --base /rhizome/',
    url: HOME,
    reuseExistingServer: false,
  },
});
