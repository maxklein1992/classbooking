import { test, expect, STORAGE } from './fixtures'

// Training uit de seed (toekomstig, capaciteit 12 → boekbaar).
const TRAINING = 'Boksles voor beginners'

test.describe('Boeken (ingelogd als gebruiker)', () => {
  test.use({ storageState: STORAGE.user })

  test('boeken, terugzien in Mijn boekingen en annuleren', async ({ page }) => {
    // Open de training vanuit het overzicht.
    await page.goto('/trainingen')
    await page.getByRole('link', { name: TRAINING }).click()
    await expect(page).toHaveURL(/\/trainingen\/.+/)

    // Boeken.
    await page.getByRole('button', { name: 'Boek deze training' }).click()
    await expect(page.getByText('Je boeking is bevestigd!')).toBeVisible()
    // De actieknop slaat om naar annuleren.
    await expect(
      page.getByRole('button', { name: 'Boeking annuleren' }),
    ).toBeVisible()

    // Terug te zien in Mijn boekingen.
    await page.goto('/mijn-boekingen')
    await expect(page.getByRole('link', { name: TRAINING })).toBeVisible()

    // Annuleren vanuit Mijn boekingen.
    await page.getByRole('button', { name: 'Annuleren' }).click()
    await expect(page.getByText('Boeking geannuleerd.')).toBeVisible()
    // De boeking verschuift naar de sectie "Geannuleerd".
    await expect(
      page.getByRole('heading', { name: 'Geannuleerd' }),
    ).toBeVisible()
  })
})

test.describe('Boeken (uitgelogd)', () => {
  test('uitgelogd kan niet boeken (ziet inlog-call-to-action)', async ({
    page,
  }) => {
    await page.goto('/trainingen')
    await page.getByRole('link', { name: TRAINING }).click()
    await expect(
      page.getByRole('link', { name: 'Log in om te boeken' }).first(),
    ).toBeVisible()
  })
})
