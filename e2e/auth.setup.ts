import { test as setup, login, STORAGE } from './fixtures'

// Logt één keer per rol in via het echte formulier en bewaart de sessie
// (cookies + localStorage-token). De authenticated tests hergebruiken deze
// bestanden, zodat we niet in elke test opnieuw inloggen (rate-limit 5/min).

setup('authenticeer als gebruiker', async ({ page }) => {
  await login(page, 'user')
  await page.context().storageState({ path: STORAGE.user })
})

setup('authenticeer als trainer', async ({ page }) => {
  await login(page, 'trainer')
  await page.context().storageState({ path: STORAGE.trainer })
})
