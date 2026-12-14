import { expect } from '@playwright/test'

import { Then, When } from '#e2e/steps/fixtures.ts'

When('I follow the first citation in the main content', async ({ page, world }) => {
  const citation = page
    .getByRole('main')
    .getByRole('link', { name: /^Fuente \d+$/ })
    .first()

  world.remembered = await citation.getAttribute('href')
  await citation.click()
})

Then("the URL ends with the citation's anchor", async ({ page, world }) => {
  await expect(page).toHaveURL(new RegExp(`${world.remembered}$`))
})

Then('the cited source is in view', async ({ page, world }) => {
  await expect(page.locator(world.remembered ?? '')).toBeInViewport()
})

Then('I see the heading level one', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

Then('the source {string} mentions {string}', async ({ page }, source: string, text: string) => {
  await expect(page.locator(`#source-${source}`)).toContainText(text)
})
