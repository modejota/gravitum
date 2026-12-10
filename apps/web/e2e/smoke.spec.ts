import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('GIVEN the running app, WHEN opening the home page, THEN it renders the component showcase', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle('Gravitum')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('GIVEN the Next rewrite, WHEN requesting the API routes, THEN docs and health are reachable', async ({
  request,
}) => {
  const docs = await request.get('/api/docs')
  const health = await request.get('/api/health')

  expect(docs.status()).toBe(200)
  expect(await health.json()).toMatchObject({ status: 'ok' })
})

test('GIVEN the home page, WHEN scanned with axe, THEN there are no WCAG 2.1 AA violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()

  expect(results.violations).toEqual([])
})
