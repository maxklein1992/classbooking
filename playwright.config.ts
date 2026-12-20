import { defineConfig, devices } from '@playwright/test'

// Losse test-database (zie docker-compose.test.yml, poort 5433). De backend die
// Playwright opstart praat hiermee, nooit met je dev-database op 5432.
const TEST_DATABASE_URL =
  'postgresql://classbooking:classbooking@localhost:5433/classbooking?schema=public'

// In dev serveert Vite alles op poort 3000 en proxyt /api naar de backend
// (3001). Playwright hoeft dus maar naar één origin te kijken.
const BASE_URL = 'http://localhost:3000'

export default defineConfig({
  testDir: './e2e',
  // Eén test tegelijk zou veiliger zijn bij gedeelde DB-state; we houden het
  // simpel met workers=1 zodat boekingstests elkaar niet in de weg zitten.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Vertraag elke actie met SLOWMO ms (handig om een headed-run te volgen).
    // Standaard 0; zet bijv. SLOWMO=800 voor een rustige demo.
    launchOptions: { slowMo: Number(process.env.SLOWMO) || 0 },
  },

  projects: [
    // Logt één keer per rol in en bewaart de sessies (e2e/.auth/*.json).
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.ts/,
    },
  ],

  // Start de hele stack voor de tests. De test-DB moet al draaien en geseed
  // zijn (npm run e2e:db:up + e2e:db:reset).
  webServer: [
    {
      command: 'npm run dev -w backend',
      url: 'http://localhost:3001/api/docs',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        DATABASE_URL: TEST_DATABASE_URL,
        JWT_SECRET: 'e2e-test-secret',
        PORT: '3001',
        NODE_ENV: 'development',
      },
    },
    {
      command: 'npm run dev -w frontend',
      url: BASE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
