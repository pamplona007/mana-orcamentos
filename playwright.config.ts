import { defineConfig, devices } from '@playwright/test'

/**
 * Porta fixa e dedicada ao E2E para não colidir com o dev server padrão (5173)
 * nem com o preview do build (4173). Pode reutilizar um servidor já aberto
 * nessa porta localmente; no CI sempre sobe um novo.
 */
const PORT = Number(process.env['PLAYWRIGHT_PORT'] ?? 5180)
const BASE_URL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  testIgnore: ['**/node_modules/**', '**/tests/unit/**'],

  timeout: 120_000,
  expect: { timeout: 15_000 },

  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,

  reporter: process.env['CI']
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    // O E2E não usa um projeto Firebase real: o stub de auth entra no lugar do
    // SDK e começa a sessão já autenticada. Nunca definido em produção.
    env: {
      ...process.env,
      VITE_AUTH_E2E: 'true',
      VITE_FIRESTORE_E2E: 'true',
      VITE_STORAGE_E2E: 'true',
    } as Record<string, string>,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
})
