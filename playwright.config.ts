import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3101;
const WEB_PORT = 5273;
const testDb = process.env.DATABASE_URL_TEST ?? 'postgresql://taskflow_test:taskflow_test_pw@localhost:5434/taskflow_test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1, // one mutable test database: no concurrent writers
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'reports/playwright-html', open: 'never' }], ['junit', { outputFile: 'reports/junit/e2e.xml' }]],
  outputDir: 'reports/playwright-artifacts',
  globalSetup: './tests/e2e/global-setup.ts',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'off',
    reducedMotion: 'reduce', locale: 'en-US', timezoneId: 'Europe/Paris',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 810 } }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: [
    {
      command: 'pnpm --filter @taskflow/api exec tsx src/server.ts',
      url: `http://localhost:${API_PORT}/api/health`, reuseExistingServer: !process.env.CI, timeout: 60_000,
      env: {
        NODE_ENV: 'test', API_PORT: String(API_PORT), DATABASE_URL: testDb, DATABASE_URL_TEST: testDb.replace('taskflow_test', 'taskflow_test'),
        WEB_ORIGIN: `http://localhost:${WEB_PORT}`, FIXED_NOW: '2026-12-09T09:00:00Z',
        RATE_LIMIT_LOGIN_MAX: '1000', RATE_LIMIT_REGISTER_MAX: '1000',
      },
    },
    {
      command: 'pnpm --filter @taskflow/web exec vite',
      url: `http://localhost:${WEB_PORT}`, reuseExistingServer: !process.env.CI, timeout: 60_000,
      env: { WEB_PORT: String(WEB_PORT), API_URL: `http://localhost:${API_PORT}` },
    },
  ],
});
