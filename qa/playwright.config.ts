import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  timeout: 12_000,
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:4173',
    extraHTTPHeaders: {
      'x-trae-test': 'qa-suite'
    },
    trace: 'on-first-retry',
    headless: process.env.HEADLESS === 'false' ? false : true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: {
      devtools: false
    }
  },
  retries: 1,
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ]
})
