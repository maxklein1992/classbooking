import { test, expect, login, USERS, STORAGE } from './fixtures'

// Deze twee doen bewust een échte login (dat is wat ze testen); ze starten
// uitgelogd (geen storageState).
test.describe('Authenticatie (echte login)', () => {
  test('inloggen met geldige gegevens', async ({ page }) => {
    await login(page, 'user')
    await expect(page.getByRole('button', { name: 'Uitloggen' })).toBeVisible()
    await expect(
      page.locator('#main-nav').getByRole('link', { name: 'Mijn boekingen' }),
    ).toBeVisible()
  })

  test('fout wachtwoord toont een foutmelding', async ({ page }) => {
    await page.goto('/login')
    await page.locator('input[type="email"]').fill(USERS.user.email)
    await page.locator('input[type="password"]').fill('verkeerd-wachtwoord')
    await page.getByRole('button', { name: 'Inloggen' }).click()

    await expect(page.locator('.alert-error')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })
})

// Hergebruikt de ingelogde sessie (geen extra login-call).
test.describe('Authenticatie (ingelogd als gebruiker)', () => {
  test.use({ storageState: STORAGE.user })

  test('uitloggen', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Uitloggen' }).click()
    await expect(page.getByRole('link', { name: 'Registreren' })).toBeVisible()
  })
})

test.describe('Authenticatie (ingelogd als trainer)', () => {
  test.use({ storageState: STORAGE.trainer })

  test('trainer ziet het trainersdashboard', async ({ page }) => {
    await page.goto('/')
    await expect(
      page.locator('#main-nav').getByRole('link', { name: 'Trainersdashboard' }),
    ).toBeVisible()
  })
})
