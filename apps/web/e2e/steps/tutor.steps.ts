import { ChapterIdSchema, type TurnEvent, type TurnRequest } from '@gravitum/contracts/tutor'
import { expect, type Page } from '@playwright/test'

import { Given, Then, When } from '#e2e/steps/fixtures.ts'
import { hydrated } from '#e2e/steps/hydration.ts'

const SEAL = `k1.${'a'.repeat(43)}`

const LIVE_STATUS = {
  ai: 'live',
  quota: { limit: 250_000, used: 25_000, resetsAt: '2026-12-12T12:00:00.000Z' },
}

const PRAISE: readonly TurnEvent[] = [{ type: 'done', reason: 'end_turn' }]

function sse(events: readonly TurnEvent[]) {
  return events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('')
}

function saying(text: string): readonly TurnEvent[] {
  return [{ type: 'text-delta', text }, { type: 'seal', seal: SEAL }, ...PRAISE]
}

async function mockTutor(page: Page, turns: TurnRequest[], reply: (request: TurnRequest) => readonly TurnEvent[]) {
  await page.route('**/api/tutor/status', route => route.fulfill({ json: LIVE_STATUS }))
  await page.route('**/api/tutor/turn', route => {
    const request: TurnRequest = route.request().postDataJSON()

    turns.push(request)

    return route.fulfill({ contentType: 'text/event-stream', body: sse(reply(request)) })
  })
}

function conversation(page: Page) {
  return page.getByRole('log', { name: 'Conversación con el tutor' })
}

Given('the tutor answers {string}', async ({ page, world }, text: string) => {
  await mockTutor(page, world.turns, () => saying(text))
})

Given('the tutor says nothing', async ({ page, world }) => {
  await mockTutor(page, world.turns, () => [])
})

Given('the tutor declines with {string}', async ({ page, world }, text: string) => {
  await mockTutor(page, world.turns, () => [
    { type: 'text-delta', text },
    { type: 'done', reason: 'off_topic' },
  ])
})

Given(
  'the tutor goes to the chapter {string} and then says {string}',
  async ({ page, world }, chapterId: string, text: string) => {
    await mockTutor(page, world.turns, (request): readonly TurnEvent[] =>
      request.seal
        ? saying(text)
        : [
            { type: 'seal', seal: SEAL },
            {
              type: 'tool-calls',
              calls: [{ id: 'call-1', name: 'go_to_chapter', input: { chapterId: ChapterIdSchema.parse(chapterId) } }],
            },
          ],
    )
  },
)

Given('the environment has no AI', async ({ page }) => {
  await page.route('**/api/tutor/status', route => route.fulfill({ json: { ai: 'off', quota: null } }))
  await page.route('**/api/tutor/turn', route => route.fulfill({ status: 503, json: { error: 'not_configured' } }))
})

When('I ask the tutor {string}', async ({ page }, question: string) => {
  await (await hydrated(page.getByRole('button', { name: /Pregunta al tutor/ }))).click()
  await page.getByRole('textbox', { name: 'Tu pregunta' }).fill(question)
  await (await hydrated(page.getByRole('button', { name: 'Enviar' }))).click()
})

When('I reopen the past conversation {string}', async ({ page }, title: string) => {
  await page
    .getByRole('region', { name: 'Conversaciones anteriores' })
    .getByRole('listitem')
    .filter({ hasText: title })
    .getByRole('button')
    .first()
    .click()
})

Then('the conversation shows {string}', async ({ page }, text: string) => {
  await expect(conversation(page).getByText(text).first()).toBeVisible()
})

Then('the conversation is visible', async ({ page }) => {
  await expect(conversation(page)).toBeVisible()
})

Then('the conversation alert says {string}', async ({ page }, text: string) => {
  await expect(conversation(page).getByRole('alert')).toContainText(text)
})

Then('the progress says {string}', async ({ page }, text: string) => {
  await expect(page.getByText(text)).toBeVisible()
})

Then('the tutor received {int} request(s)', ({ world }, count: number) => {
  expect(world.turns).toHaveLength(count)
})

Then('the tutor received a question about the {string} page', ({ world }, name: string) => {
  expect(world.turns[0]?.context.page).toBe(name)
})

Then('the second request returns the result of the call {string}', ({ world }, id: string) => {
  expect(world.turns[1]?.messages.at(-1)?.content[0]).toMatchObject({ type: 'tool_result', toolUseId: id })
})

Then('the chapter {string} is in view', async ({ page }, id: string) => {
  await expect(page.locator(`#${id}`)).toBeInViewport()
})

Then('the question box has the focus', async ({ page }) => {
  await expect(page.getByRole('textbox', { name: 'Tu pregunta' })).toBeFocused()
})

Then('the launcher {string} has the focus', async ({ page }, name: string) => {
  await expect(page.getByRole('button', { name })).toBeFocused()
})

When('I delete the past conversation {string}', async ({ page }, title: string) => {
  await (await hydrated(page.getByRole('button', { name: `Eliminar la conversación «${title}»` }))).click()
})

Then('the conversation is not visible', async ({ page }) => {
  await expect(conversation(page)).toBeHidden()
})
