import { test, expect } from './fixtures'

// Zoeken + filteren gebeurt client-side. We asserten bewust op zichtbaar/afwezig
// en NIET op een absoluut totaal: andere tests (trainer maakt een training aan)
// kunnen het aantal trainingen in de gedeelde test-DB veranderen.
// Seed-trainingen: Boksles voor beginners (BOXING), Footvolley op het strand
// (FOOTVOLLEY), Ochtend Yoga (YOGA), HIIT Bootcamp (HIIT). Geen login nodig.

test.describe('Trainingen zoeken en filteren', () => {
  test('zoeken op term beperkt de resultaten', async ({ page }) => {
    await page.goto('/trainingen')

    // Bij start zijn de seed-trainingen zichtbaar en staat er een resultaatteller.
    await expect(page.locator('.result-count')).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Boksles voor beginners' }),
    ).toBeVisible()

    // Zoek op "yoga": Ochtend Yoga blijft, Boksles verdwijnt uit de resultaten.
    await page.getByLabel('Zoek trainingen').fill('yoga')
    await expect(page.getByRole('link', { name: 'Ochtend Yoga' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Boksles voor beginners' }),
    ).toHaveCount(0)
  })

  test('filteren op sport en daarna filters wissen', async ({ page }) => {
    await page.goto('/trainingen')

    // Filter op sport BOXING via de <select>: yoga verdwijnt, boksen blijft.
    await page.getByLabel('Sport').selectOption('BOXING')
    await expect(
      page.getByRole('link', { name: 'Boksles voor beginners' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ochtend Yoga' })).toHaveCount(0)

    // "Filters wissen" brengt de niet-boks trainingen terug.
    await page.getByRole('button', { name: 'Filters wissen' }).click()
    await expect(page.getByRole('link', { name: 'Ochtend Yoga' })).toBeVisible()
  })
})
