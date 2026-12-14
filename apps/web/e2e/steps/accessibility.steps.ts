import { AxeBuilder } from '@axe-core/playwright'
import { expect } from '@playwright/test'

import { Given, Then } from '#e2e/steps/fixtures.ts'

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

const VIEWPORT_HEIGHT = 800

Then('the page has no accessibility violations', async ({ page }) => {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(animation => animation.playState !== 'running' || animation.effect?.getTiming().iterations === Infinity),
  )

  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()

  const summary = results.violations.map(violation => ({
    rule: violation.id,
    help: violation.help,
    targets: violation.nodes.map(node => node.target.join(' ')),
  }))

  expect(summary).toEqual([])
})

Given('I use a screen {int} pixels wide', async ({ page }, width: number) => {
  await page.setViewportSize({ width, height: VIEWPORT_HEIGHT })
})

Then('the page does not scroll sideways', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

  expect(overflow).toBeLessThanOrEqual(0)
})

Then('the main content has the focus', async ({ page }) => {
  await expect(page.getByRole('main')).toBeFocused()
})

Then('the button {string} has the focus', async ({ page }, name: string) => {
  await expect(page.getByRole('button', { name, exact: true })).toBeFocused()
})
