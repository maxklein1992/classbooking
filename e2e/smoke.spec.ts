import { test, expect } from './fixtures'

test.describe('Smoke', () => {
  test('homepage laadt en toont de navigatie', async ({ page }) => {
    await page.goto('/')
    // Merk/brand-link naar home is altijd aanwezig.
    await expect(page.locator('a.brand')).toBeVisible()
    // Hoofdnavigatie staat er (scope naar #main-nav; de footer heeft dezelfde links).
    await expect(
      page.locator('#main-nav').getByRole('link', { name: 'Trainingen' }),
    ).toBeVisible()
  })

  test('taal staat op Nederlands (via init-script)', async ({ page }) => {
    await page.goto('/login')
    // Zou in het Portugees laden zonder de fixture; nu Nederlands.
    await expect(page.getByRole('heading', { name: 'Inloggen' })).toBeVisible()
  })
})
