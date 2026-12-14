import { expect } from '@playwright/test'

import { Then, When } from '#e2e/steps/fixtures.ts'

const CORNER = { x: 10, y: 10 }

Then('the text {string} disappears within {int} seconds', async ({ page }, text: string, seconds: number) => {
  await expect(page.getByText(text)).toBeHidden({ timeout: seconds * 1000 })
})

When('I click the top left corner of the return map', async ({ page }) => {
  await page.locator('canvas[aria-hidden]').click({ position: CORNER })
})
