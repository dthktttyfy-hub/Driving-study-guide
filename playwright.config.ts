import { defineConfig, devices } from '@playwright/test'

const port = process.env.PLAYWRIGHT_PORT || '4173'
const preview = 'npm run preview -- --host 127.0.0.1 --port ' + port + ' --strictPort'

export default defineConfig({
  testDir: './tests/browser',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['dot'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:' + port, trace: process.env.CI ? 'retain-on-failure' : 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: process.env.PLAYWRIGHT_PREBUILT === '1' ? preview : 'npm run build && ' + preview,
    url: 'http://127.0.0.1:' + port,
    reuseExistingServer: !process.env.CI,
  },
})
