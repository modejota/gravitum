import { expect, type Locator } from '@playwright/test'

export async function hydrated(target: Locator) {
  await expect
    .poll(() => target.evaluate(element => Object.keys(element).some(key => key.startsWith('__reactProps$'))))
    .toBe(true)

  return target
}
