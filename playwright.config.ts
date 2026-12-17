import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5173'
export default defineConfig({
  testDir: 'tests/browser',
  use: { channel: 'chrome', baseURL },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
})
