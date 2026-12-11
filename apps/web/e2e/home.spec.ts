import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/gravity', '/orbits'] as const

test('GIVEN the home page, WHEN starting with book I, THEN it opens the gravity lesson', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: /Dos cuerpos cualesquiera se atraen/ })).toBeVisible()

  await page.getByRole('link', { name: 'Empezar por el libro I' }).click()

  await expect(page).toHaveURL(/\/gravity$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Libro I. La gravedad, paso a paso' })).toBeVisible()
})

test('GIVEN the home page, WHEN opening book II, THEN it opens the orbit gallery', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('link', { name: 'Abrir el libro II' }).click()

  await expect(page).toHaveURL(/\/orbits$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Libro II. El problema de los tres cuerpos' })).toBeVisible()
})

for (const route of ROUTES) {
  test(`GIVEN ${route}, WHEN scanned with axe, THEN there are no WCAG 2.1 AA violations`, async ({ page }) => {
    await page.goto(route)

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()

    expect(results.violations).toEqual([])
  })
}
