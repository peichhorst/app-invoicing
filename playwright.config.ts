import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

dotenv.config({ path: '.env.local' });

const baseURL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';
const allowedVideoModes = new Set(['off', 'on', 'retain-on-failure', 'on-first-retry']);
const videoMode =
  process.env.PLAYWRIGHT_VIDEO && allowedVideoModes.has(process.env.PLAYWRIGHT_VIDEO)
    ? (process.env.PLAYWRIGHT_VIDEO as 'off' | 'on' | 'retain-on-failure' | 'on-first-retry')
    : 'retain-on-failure';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: videoMode,
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'pnpm dev',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
