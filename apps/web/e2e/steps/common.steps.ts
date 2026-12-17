import { expect } from '@playwright/test'

import { Given, Then, When } from '#e2e/steps/fixtures.ts'
import { hydrated } from '#e2e/steps/hydration.ts'

const SLOW = 30_000

Given('I open {string}', async ({ page }, path: string) => {
  await page.goto(path)
  await page.waitForFunction(() =>
    [...document.querySelectorAll('button, input, [role="slider"]')].every(element =>
      Object.keys(element).some(key => key.startsWith('__reactProps')),
    ),
  )
})

Given('I look inside the navigation {string}', ({ page, world }, name: string) => {
  world.scope = page.getByRole('navigation', { name })
})

Given('I look inside the complementary {string}', ({ page, world }, name: string) => {
  world.scope = page.getByRole('complementary', { name })
})

Given('I look inside the region {string}', ({ page, world }, name: string) => {
  world.scope = page.getByRole('region', { name })
})

Given('I look at the {string} lab', ({ page, world }, lab: string) => {
  world.scope = page.locator(`[data-tutor-target="lab:${lab}"]`)
})

When('I click the link {string}', async ({ world }, name: string) => {
  await (await hydrated(world.scope.getByRole('link', { name }))).click()
})

When('I click the button {string}', async ({ world }, name: string) => {
  await (await hydrated(world.scope.getByRole('button', { name }))).click()
})

When('I click the exact button {string}', async ({ world }, name: string) => {
  await (await hydrated(world.scope.getByRole('button', { name, exact: true }))).click()
})

When('I click the exact text {string}', async ({ world }, text: string) => {
  await (await hydrated(world.scope.getByText(text, { exact: true }))).click()
})

When('I choose the option {string}', async ({ world }, name: string) => {
  await (await hydrated(world.scope.getByRole('radio', { name }))).click()
})

When('I check the hidden option {string}', async ({ world }, name: string) => {
  const radio = world.scope.getByRole('radio', { name })

  await (await hydrated(radio)).locator('..').click()
})

When('I open the settings', async ({ page }) => {
  await (await hydrated(page.getByRole('button', { name: /^(Settings|Ajustes)$/ }))).click()
  await expect(page.getByRole('radiogroup', { name: /^(Language|Idioma)$/ })).toBeVisible()
})

When('I switch the setting {string}', async ({ page }, name: string) => {
  await (await hydrated(page.getByRole('switch', { name }))).click()
})

When('I press {string} on the slider {string}', async ({ world }, key: string, name: string) => {
  await (await hydrated(world.scope.getByRole('slider', { name }))).press(key)
})

When('I press the key {string}', async ({ page }, key: string) => {
  await page.keyboard.press(key)
})

When('I request {string}', async ({ request, world }, path: string) => {
  world.response = await request.get(path)
})

Then('the response status is {int}', ({ world }, status: number) => {
  expect(world.response?.status()).toBe(status)
})

Then('the response reports status {string}', async ({ world }, status: string) => {
  expect(await world.response?.json()).toMatchObject({ status })
})

Then('the URL matches {string}', async ({ page }, pattern: string) => {
  await expect(page).toHaveURL(new RegExp(pattern))
})

Then('the page language is {string}', async ({ page }, language: string) => {
  await expect(page.locator('html')).toHaveAttribute('lang', language)
})

Then('I see the heading {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
})

Then('I see the section heading {string} in view', async ({ page }, name: string) => {
  await expect(page.getByRole('heading', { level: 2, name })).toBeInViewport()
})

Then('I see the text {string}', async ({ world }, text: string) => {
  await expect(world.scope.getByText(text).first()).toBeVisible()
})

Then('I see the text {string} within {int} seconds', async ({ world }, text: string, seconds: number) => {
  await expect(world.scope.getByText(text).first()).toBeVisible({ timeout: seconds * 1000 })
})

Then('I see the text matching {string}', async ({ world }, pattern: string) => {
  await expect(world.scope.getByText(new RegExp(pattern)).first()).toBeVisible()
})

Then('I see the exact text {string}', async ({ world }, text: string) => {
  await expect(world.scope.getByText(text, { exact: true })).toBeVisible()
})

Then('I do not see the exact text {string}', async ({ world }, text: string) => {
  await expect(world.scope.getByText(text, { exact: true })).toBeHidden()
})

Then('I see the link {string}', async ({ world }, name: string) => {
  await expect(world.scope.getByRole('link', { name })).toBeVisible()
})

Then('I see the button {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
})

Then('I do not see the button {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('button', { name, exact: true })).toBeHidden()
})

Then('the button {string} is disabled', async ({ world }, name: string) => {
  await expect(world.scope.getByRole('button', { name })).toBeDisabled()
})

Then('the option {string} is not selected', async ({ page }, name: string) => {
  await expect(page.getByRole('radio', { name })).not.toBeChecked()
})

Then('no option is selected', async ({ page }) => {
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
})

Then('the link {string} has the focus', async ({ page }, name: string) => {
  await expect(page.getByRole('link', { name })).toBeFocused()
})

Then('I do not see the link {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('link', { name })).toBeHidden()
})

Then('I see the region {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('region', { name })).toBeVisible()
})

Then('I do not see the region {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('region', { name })).toBeHidden()
})

Then('the list {string} contains {string}', async ({ page }, name: string, text: string) => {
  await expect(page.getByRole('list', { name }).getByText(text)).toBeVisible()
})

Then('the option {string} is selected', async ({ page }, name: string) => {
  await expect(page.getByRole('radio', { name })).toBeChecked()
})

Then('the {string} area says {string}', async ({ world }, testId: string, text: string) => {
  await expect(world.scope.getByTestId(testId)).toContainText(text, { timeout: SLOW })
})

Then('the status says {string}', async ({ world }, text: string) => {
  await expect(world.scope.getByRole('status')).toContainText(text)
})

Then('the navigation {string} says {string}', async ({ page }, name: string, text: string) => {
  await expect(page.getByRole('navigation', { name })).toContainText(text)
})

Given('I look at the whole page', ({ page, world }) => {
  world.scope = page.locator('body')
})

Given('I look inside the article {string}', ({ page, world }, name: string) => {
  world.scope = page.getByRole('article', { name })
})

When('I reload the page', async ({ page }) => {
  await page.reload()
})

Then('the first orbit in the list is {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('list', { name: 'Órbitas', exact: true }).getByRole('listitem').first()).toContainText(
    name,
  )
})

Then('I see the table {string}', async ({ page }, name: string) => {
  await expect(page.getByRole('table', { name })).toBeVisible()
})

Then('the table {string} has a row for {string}', async ({ page }, name: string, row: string) => {
  await expect(page.getByRole('table', { name }).getByRole('row', { name: row })).toBeVisible()
})

Then('I see the list item {string}', async ({ world }, text: string) => {
  await expect(world.scope.getByRole('listitem').filter({ hasText: text }).first()).toBeVisible()
})

Then('the setting {string} is off', async ({ page }, name: string) => {
  await expect(page.getByRole('switch', { name })).not.toBeChecked()
})

Then('the setting {string} is on', async ({ page }, name: string) => {
  await expect(page.getByRole('switch', { name })).toBeChecked()
})

Then('the page is scrolled to the top', async ({ page }) => {
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

Then('the button {string} is pressed', async ({ world }, name: string) => {
  await expect(world.scope.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
})

Then('the button {string} is not pressed', async ({ world }, name: string) => {
  await expect(world.scope.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false')
})

When('I pick the choice {string}', async ({ world }, label: string) => {
  await (await hydrated(world.scope.locator('label').filter({ hasText: label }))).click()
})

Then('the orbit list does not mention {string}', async ({ page }, text: string) => {
  await expect(page.getByRole('list', { name: 'Órbitas', exact: true })).not.toContainText(text)
})

When('I click the exact link {string}', async ({ world }, name: string) => {
  await (await hydrated(world.scope.getByRole('link', { name, exact: true }))).click()
})

Then('I see the exact link {string}', async ({ world }, name: string) => {
  await expect(world.scope.getByRole('link', { name, exact: true })).toBeVisible()
})
