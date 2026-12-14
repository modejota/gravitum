import { expect } from '@playwright/test'

import { Then, When } from '#e2e/steps/fixtures.ts'
import { hydrated } from '#e2e/steps/hydration.ts'

When('I note the text of the {string}', async ({ world }, testId: string) => {
  world.remembered = await world.scope.getByTestId(testId).textContent()
})

When('I pick the prediction {string}', async ({ world }, choice: string) => {
  const option = world.scope
    .getByRole('region', { name: /^(Predicción|Prediction):/ })
    .getByText(choice, { exact: true })

  await (await hydrated(option)).click()
})

Then('the {string} differs from the noted text', async ({ world }, testId: string) => {
  await expect(world.scope.getByTestId(testId)).not.toHaveText(world.remembered ?? '')
})
