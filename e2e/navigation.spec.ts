import { test, expect } from './fixtures'

test.describe('Navigatie (uitgelogd)', () => {
  test('navigeren naar Trainingen en Blog via de nav', async ({ page }) => {
    await page.goto('/')
    const nav = page.locator('#main-nav')

    await nav.getByRole('link', { name: 'Trainingen' }).click()
    await expect(page).toHaveURL(/\/trainingen$/)

    await nav.getByRole('link', { name: 'Blog' }).click()
    await expect(page).toHaveURL(/\/blog$/)
  })

  test('uitgelogd toont Inloggen en Registreren', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Inloggen' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Registreren' })).toBeVisible()
  })

  test('beschermde route stuurt uitgelogde gebruiker naar login', async ({
    page,
  }) => {
    await page.goto('/mijn-boekingen')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: 'Inloggen' })).toBeVisible()
  })
})
