import { test, expect } from './fixtures'

// Registratie draait tegen de echte /auth/register endpoint en schrijft naar de
// test-database. Elke run gebruikt een uniek e-mailadres zodat de test niet
// botst met een eerdere run (ook zonder DB-reset). Geen storageState: we willen
// juist uitgelogd beginnen.

test.describe('Registreren', () => {
  test('nieuw account aanmaken logt je direct in', async ({ page }) => {
    const email = `e2e-${Date.now()}@demo.com`

    await page.goto('/register')
    await expect(page.getByRole('heading', { name: 'Account aanmaken' })).toBeVisible()

    await page.getByLabel('Naam').fill('E2E Tester')
    await page.getByLabel('E-mailadres').fill(email)
    await page.getByLabel('Wachtwoord').fill('password123')
    await page.getByRole('button', { name: 'Registreren' }).click()

    // Na succes stuurt de app naar home én is de gebruiker ingelogd.
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('button', { name: 'Uitloggen' })).toBeVisible()
  })

  test('te kort wachtwoord blokkeert het aanmaken', async ({ page }) => {
    await page.goto('/register')

    await page.getByLabel('Naam').fill('E2E Tester')
    await page.getByLabel('E-mailadres').fill(`e2e-${Date.now()}@demo.com`)
    // Het wachtwoordveld heeft minLength=6, dus de browser blokkeert de submit
    // (native constraint validation) nog vóór onze eigen check. Resultaat: er
    // wordt geen account aangemaakt en we blijven uitgelogd op /register.
    await page.getByLabel('Wachtwoord').fill('123')
    await page.getByRole('button', { name: 'Registreren' }).click()

    await expect(page).toHaveURL(/\/register$/)
    await expect(
      page.getByRole('button', { name: 'Uitloggen' }),
    ).toHaveCount(0)
    // Het veld is ongeldig volgens de browser (constraint validation).
    const valid = await page
      .getByLabel('Wachtwoord')
      .evaluate((el: HTMLInputElement) => el.checkValidity())
    expect(valid).toBe(false)
  })
})
