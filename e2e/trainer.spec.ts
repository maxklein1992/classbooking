import { test, expect, STORAGE } from './fixtures'

test.describe('Trainer (ingelogd als trainer)', () => {
  test.use({ storageState: STORAGE.trainer })

  test('maakt een nieuwe training aan die in het dashboard verschijnt', async ({
    page,
  }) => {
    // Unieke titel zodat de test herhaalbaar is en we 'm terug kunnen vinden.
    const title = `E2E Testtraining ${Date.now()}`

    // Via het dashboard naar het aanmaakformulier.
    await page.goto('/trainer')
    await page.getByRole('link', { name: 'Nieuwe training' }).click()
    await expect(page).toHaveURL(/\/trainer\/trainingen\/nieuw$/)

    // Formulier invullen (verplichte velden + wat context).
    await page.getByLabel('Titel').fill(title)
    await page.getByLabel('Beschrijving').fill('Aangemaakt door een E2E-test.')
    await page.getByLabel('Sport').selectOption('BOXING')
    await page.getByLabel('Starttijd').fill('2030-06-01T18:00')
    await page.getByLabel('Eindtijd').fill('2030-06-01T19:00')
    await page.getByLabel('Locatie / accommodatie').fill('Sporthal E2E')
    await page.getByLabel('Stad').fill('Amsterdam')
    await page.getByLabel('Capaciteit').fill('10')
    await page.getByLabel('Prijs (€)').fill('12')

    // Aanmaken.
    await page.getByRole('button', { name: 'Training aanmaken' }).click()

    // Terug op het dashboard en de nieuwe training staat in de lijst.
    await expect(page).toHaveURL(/\/trainer$/)
    await expect(page.getByText(title)).toBeVisible()
  })
})

test.describe('Trainer (ingelogd als gebruiker)', () => {
  test.use({ storageState: STORAGE.user })

  test('gewone gebruiker mag niet bij het aanmaakformulier', async ({
    page,
  }) => {
    await page.goto('/trainer/trainingen/nieuw')
    // Niet-trainer wordt weggestuurd (geen aanmaakknop zichtbaar).
    await expect(
      page.getByRole('button', { name: 'Training aanmaken' }),
    ).toHaveCount(0)
  })
})
