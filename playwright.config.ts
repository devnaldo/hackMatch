import { defineConfig, devices } from '@playwright/test';

const BACKEND_URL = process.env.E2E_BACKEND_URL || 'http://localhost:5000';
const CLIENT_URL = process.env.E2E_CLIENT_URL || 'http://localhost:3100';
const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ||
  'postgresql://postgres:postgrespassword@localhost:5433/hackmatch_e2e?schema=public';
const JWT_SECRET = 'e2e_secret_key_for_hackmatch_ci_1234567890';

if (E2E_DATABASE_URL.includes('neon') || E2E_DATABASE_URL.includes('sslmode=require')) {
  throw new Error('Refusing to run Playwright against a production/non-local database.');
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list']],
  use: {
    baseURL: CLIENT_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run build && npm run migrate && npm run db:seed && node dist/server.js',
      cwd: './backend',
      url: `${BACKEND_URL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 180000,
      env: {
        DATABASE_URL: E2E_DATABASE_URL,
        JWT_SECRET,
        CLIENT_URL,
        AUTO_SEED: 'false',
        PORT: '5000',
        NODE_ENV: 'test',
      },
    },
    {
      command: 'npm run dev -- --port 3100 --strictPort',
      cwd: './client',
      url: CLIENT_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
      env: {
        VITE_API_URL: BACKEND_URL,
      },
    },
  ],
});
