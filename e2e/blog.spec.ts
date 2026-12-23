import { test, expect } from './fixtures'

// Eerste blogpost uit frontend/src/blog/posts.ts.
const POST = {
  slug: '5-tips-om-het-meeste-uit-je-training-te-halen',
  title: '5 tips om het meeste uit je training te halen',
}

test.describe('Blog', () => {
  test('overzicht toont posts en je kunt doorklikken naar een artikel', async ({
    page,
  }) => {
    await page.goto('/blog')
    await expect(page.getByRole('heading', { name: 'Blog', level: 1 })).toBeVisible()

    // Klik door naar het eerste artikel (titel-link; er zijn meerdere links
    // naar dezelfde post, dus .first()).
    await page.getByRole('link', { name: POST.title }).first().click()

    await expect(page).toHaveURL(new RegExp(`/blog/${POST.slug}$`))
    await expect(page.getByRole('heading', { name: POST.title, level: 1 })).toBeVisible()
  })
})
