import type { TurnRequest } from '@gravitum/contracts/tutor'
import type { APIResponse, Locator } from '@playwright/test'
import { createBdd, test as base } from 'playwright-bdd'

export type World = {
  scope: Locator
  response: APIResponse | undefined
  remembered: string | null
  turns: TurnRequest[]
}

const DEFAULT_LOCALE = 'es-ES'

const LANGUAGE_TAG = '@lang-'

const DESKTOP_TAG = '@desktop'

const MOBILE_TAG = '@mobile'

const ASSESSMENT_TAG = '@assessment'

export const test = base.extend<{ world: World; viewportScope: void }>({
  locale: async ({ $tags }, use) => {
    const tag = $tags.find(name => name.startsWith(LANGUAGE_TAG))

    await use(tag ? tag.slice(LANGUAGE_TAG.length) : DEFAULT_LOCALE)
  },
  viewportScope: [
    async ({ $tags, isMobile }, use, testInfo) => {
      testInfo.skip($tags.includes(DESKTOP_TAG) && isMobile, 'Only meaningful on a desktop viewport')
      testInfo.skip($tags.includes(MOBILE_TAG) && !isMobile, 'Only meaningful on a phone viewport')

      await use()
    },
    { auto: true },
  ],
  page: async ({ page, $tags }, use) => {
    if ($tags.includes(ASSESSMENT_TAG)) {
      await page.addInitScript(() => localStorage.setItem('gravitum.predictions', 'on'))
    }

    await use(page)
  },
  world: async ({ page }, use) => {
    await use({ scope: page.locator('body'), response: undefined, remembered: null, turns: [] })
  },
})

export const { Given, When, Then } = createBdd(test)
