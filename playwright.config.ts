import { defineConfig } from '@playwright/test'

const port = Number(process.env.SPRITR_TEST_PORT ?? 5173)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw RangeError('Invalid SPRITR_TEST_PORT.')
const baseURL = 'http://127.0.0.1:' + port
export default defineConfig({
  testDir: 'tests/browser',
  use: { channel: 'chrome', baseURL },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
})
