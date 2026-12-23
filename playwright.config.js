import { defineConfig, devices } from '@playwright/test';

const preview = (port, args) => ({
  command: `pnpm exec vite preview --host 127.0.0.1 --strictPort --bypass-lock --port ${port} ${args}`,
  url: `http://127.0.0.1:${port}/`,
  reuseExistingServer: false,
});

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
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure', launchOptions: drawing.launchOptions },
  projects: [
    {
      name: 'app',
      testIgnore: ['source-preview.spec.js', 'beta.spec.js'],
      use: { baseURL: 'http://127.0.0.1:4317/rhizome/' },
    },
    {
      name: 'beta',
      testMatch: 'beta.spec.js',
      workers: drawing.workers,
      use: { baseURL: 'http://127.0.0.1:4317/rhizome/' },
    },
    {
      name: 'source-preview',
      testMatch: 'source-preview.spec.js',
      use: { baseURL: 'http://127.0.0.1:4318/' },
    },
  ],
  webServer: [
    { ...preview(4317, '--base /rhizome/'), url: 'http://127.0.0.1:4317/rhizome/' },
    preview(4318, '--outDir .'),
  ],
});
