import { test as base, expect, type Page } from '@playwright/test'

// De app leest de taal alleen uit localStorage (key `classbooking_lang`), met
// Portugees als fallback. Een verse browser zou dus in het Portugees laden.
// We zetten de taal vóór het laden op Nederlands, zodat tests tegen vaste,
// Nederlandse teksten kunnen matchen.
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      try {
        window.localStorage.setItem('classbooking_lang', 'nl')
      } catch {
        /* localStorage niet beschikbaar; negeren */
      }
    })
    await use(context)
  },
})

// Seed-gebruikers uit backend/prisma/seed.ts
export const USERS = {
  user: { email: 'user@demo.com', password: 'password123' },
  trainer: { email: 'trainer@demo.com', password: 'password123' },
} as const

// Opgeslagen sessies (cookies + localStorage) per rol. Het setup-project logt
// één keer in en schrijft deze bestanden; andere tests hergebruiken ze via
// test.use({ storageState }). Zo raken we de login-rate-limit (5/min) niet.
export const STORAGE = {
  user: 'e2e/.auth/user.json',
  trainer: 'e2e/.auth/trainer.json',
} as const

// Logt in via het echte UI-formulier (dus inclusief cookies/CSRF, net als een
// echte gebruiker). Wacht tot de "Uitloggen"-knop verschijnt als bewijs.
export async function login(page: Page, who: keyof typeof USERS = 'user') {
  const creds = USERS[who]
  await page.goto('/login')
  await page.locator('input[type="email"]').fill(creds.email)
  await page.locator('input[type="password"]').fill(creds.password)
  await page.getByRole('button', { name: 'Inloggen' }).click()
  await expect(page.getByRole('button', { name: 'Uitloggen' })).toBeVisible()
}

export { expect }
