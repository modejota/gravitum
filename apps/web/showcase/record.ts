import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import type { TurnEvent, TutorStatus } from '@gravitum/contracts/tutor'
import { chromium, type Browser, type Locator, type Page } from '@playwright/test'

const BASE_URL = 'http://localhost:3000'

const VIEWPORT = { width: 1280, height: 720 }

const ASSETS = fileURLToPath(new URL('../../../docs/media/showcase/assets/', import.meta.url))

const TUTOR_STATUS: TutorStatus = {
  ai: 'live',
  quota: { limit: 250_000, used: 12_000, resetsAt: '2026-12-16T12:00:00.000Z' },
}

const TUTOR_ANSWER = [
  'It drops to a **quarter**. ',
  'Gravity falls with the square of the distance, ',
  'so twice as far gives 1/2² = 1/4 of the pull.\n\n',
  'Try it in the experiment above: set the distance to × 2 and make your prediction before you check.',
]

function easeInOutCubic(progress: number) {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
}

function drawCursor() {
  addEventListener('DOMContentLoaded', () => {
    const cursor = document.createElement('div')

    cursor.style.cssText =
      'position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;margin:-3px 0 0 -3px;left:-50px;top:-50px;transition:transform .12s'
    cursor.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2 L3 18 L7.5 13.5 L10.5 20 L13 19 L10 12.5 L16 12.5 Z" fill="#1c1a16" stroke="#f0ebe0" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    document.documentElement.append(cursor)
    addEventListener(
      'mousemove',
      event => {
        cursor.style.left = `${event.clientX}px`
        cursor.style.top = `${event.clientY}px`
      },
      true,
    )
    addEventListener('mousedown', () => (cursor.style.transform = 'scale(.82)'), true)
    addEventListener('mouseup', () => (cursor.style.transform = ''), true)
  })
}

function scrollSmoothly([distance, duration]: readonly [number, number]) {
  const from = scrollY
  const start = performance.now()

  return new Promise<void>(resolve => {
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2

      scrollTo({ top: from + distance * eased, behavior: 'instant' })

      if (progress < 1) requestAnimationFrame(step)
      else resolve()
    }

    requestAnimationFrame(step)
  })
}

function serverSentEvents(events: readonly TurnEvent[]) {
  return events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('')
}

async function inSequence<Item>([item, ...rest]: readonly Item[], task: (item: Item) => Promise<void>): Promise<void> {
  if (item === undefined) return

  await task(item)
  await inSequence(rest, task)
}

class Camera {
  readonly page: Page
  private readonly startedAt = Date.now()
  private cursor = { x: 900, y: 420 }
  rollingAt = 0

  constructor(page: Page) {
    this.page = page
  }

  async open(path: string) {
    await this.page.mouse.move(this.cursor.x, this.cursor.y)
    await this.page.goto(BASE_URL + path)
    await this.page.waitForLoadState('networkidle')
    await this.wait(700)
  }

  roll() {
    this.rollingAt = (Date.now() - this.startedAt) / 1000
  }

  wait(milliseconds: number) {
    return this.page.waitForTimeout(milliseconds)
  }

  async glide(x: number, y: number, duration = 650) {
    const from = this.cursor
    const steps = Math.max(8, Math.round(duration / 16))

    await inSequence(
      Array.from({ length: steps }, (_, index) => easeInOutCubic((index + 1) / steps)),
      async progress => {
        await this.page.mouse.move(from.x + (x - from.x) * progress, from.y + (y - from.y) * progress)
        await this.wait(duration / steps)
      },
    )

    this.cursor = { x, y }
  }

  async click(target: Locator, duration = 650) {
    await target.scrollIntoViewIfNeeded()

    const box = await target.boundingBox()

    if (!box) throw new Error(`Nothing to click for ${target.toString()}`)

    await this.glide(box.x + box.width / 2, box.y + box.height / 2, duration)
    await this.wait(120)
    await this.page.mouse.down()
    await this.wait(90)
    await this.page.mouse.up()
  }

  scroll(distance: number, duration: number) {
    return this.page.evaluate(scrollSmoothly, [distance, duration] as const)
  }

  async scrollTo(target: Locator, duration: number, margin = 0) {
    const top = await target.evaluate(element => element.getBoundingClientRect().top)

    await this.scroll(top - margin, duration)
  }

  async jumpTo(target: Locator, margin = 0) {
    await target.evaluate(
      (element, gap) => scrollTo({ top: element.getBoundingClientRect().top + scrollY - gap, behavior: 'instant' }),
      margin,
    )
    await this.wait(800)
  }
}

type Shot = (camera: Camera) => Promise<void>

const SHOTS = {
  async home(camera) {
    await camera.open('/en')
    camera.roll()
    await camera.wait(1300)
    await camera.scroll(430, 1800)
    await camera.glide(700, 560, 700)
    await camera.wait(900)
  },

  async lab(camera) {
    await camera.open('/en/gravity')

    const lab = camera.page.locator('[data-tutor-target="lab:force-lab"]')
    const slider = lab.getByRole('slider', { name: 'Distance between their centres' })

    await camera.jumpTo(lab, 20)
    camera.roll()
    await camera.click(slider, 450)
    await camera.wait(150)
    await slider.press('ArrowRight')
    await camera.wait(400)
    await camera.click(lab.getByRole('region', { name: /^Prediction:/ }).getByText('× 0.444', { exact: true }), 450)
    await camera.wait(250)
    await camera.click(lab.getByRole('button', { name: 'Check' }), 400)
    await camera.wait(2200)
  },

  async tutor(camera) {
    const { page } = camera

    const answer: TurnEvent[] = [
      ...TUTOR_ANSWER.map((text): TurnEvent => ({ type: 'text-delta', text })),
      { type: 'seal', seal: `k1.${'a'.repeat(43)}` },
      { type: 'done', reason: 'end_turn' },
    ]

    await page.route('**/api/tutor/status', route => route.fulfill({ json: TUTOR_STATUS }))
    await page.route('**/api/tutor/turn', async route => {
      await camera.wait(700)
      await route.fulfill({ contentType: 'text/event-stream', body: serverSentEvents(answer) })
    })
    await camera.open('/en/gravity')
    await camera.click(page.getByRole('button', { name: /Ask the tutor/ }), 400)
    await camera.wait(500)

    const question = page.getByRole('textbox', { name: 'Your question' })

    await question.click()
    camera.roll()
    await question.pressSequentially('What happens to the force if I double the distance?', { delay: 28 })
    await camera.wait(200)
    await camera.click(page.getByRole('button', { name: 'Send' }), 450)
    await page
      .getByRole('log')
      .getByText(/quarter/)
      .first()
      .waitFor()
    await camera.wait(3000)
  },

  async book2(camera) {
    await camera.open('/en/orbits')
    camera.roll()
    await camera.wait(2000)
    await camera.scrollTo(camera.page.locator('#gallery'), 2000, 10)
    await camera.glide(640, 300, 600)
    await camera.wait(900)
  },

  async gallery(camera) {
    const { page } = camera

    await camera.open('/en/orbits')
    await camera.jumpTo(page.locator('#gallery'), 10)
    camera.roll()
    await camera.click(page.getByText('Unstable', { exact: true }), 500)
    await camera.wait(1100)
    await camera.click(page.getByText('All', { exact: true }), 400)
    await camera.wait(300)
    await camera.scroll(560, 1100)
    await camera.wait(200)
    await camera.click(page.locator('a[href="/en/orbits/goggles"]').last(), 450)
    await camera.wait(300)
  },

  async goggles(camera) {
    await camera.open('/en/orbits/goggles')
    await camera.wait(600)
    camera.roll()
    await camera.glide(330, 470, 900)
    await camera.wait(3200)
  },

  async nudge(camera) {
    const { page } = camera

    await camera.open('/en/orbits/goggles')
    await camera.jumpTo(page.getByRole('heading', { name: 'What if you give it a nudge?' }), 30)
    camera.roll()
    await camera.click(page.getByText('The bodies will have taken another path', { exact: true }), 700)
    await camera.wait(300)
    await camera.click(page.getByRole('button', { name: 'Check' }), 450)
    await camera.wait(500)
    await camera.scroll(430, 1400)
    await camera.glide(1270, 300, 300)
    await camera.wait(4500)
  },

  async explorer(camera) {
    await camera.open('/en/orbits/explorer')
    await camera.scroll(330, 1)
    await camera.wait(700)
    camera.roll()
    await camera.click(camera.page.getByRole('button', { name: /Refine/ }), 800)
    await camera.wait(4500)
  },

  async bibliography(camera) {
    await camera.open('/en/bibliography')
    camera.roll()
    await camera.wait(900)
    await camera.scroll(1500, 2800)
    await camera.glide(600, 400, 500)
    await camera.wait(800)
  },
} satisfies Record<string, Shot>

function isShotName(name: string): name is keyof typeof SHOTS {
  return Object.hasOwn(SHOTS, name)
}

async function record(browser: Browser, name: string, shot: Shot) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    locale: 'en-US',
    recordVideo: { dir: ASSETS, size: VIEWPORT },
  })

  await context.addInitScript(drawCursor)

  const page = await context.newPage()
  const camera = new Camera(page)

  await shot(camera)

  const video = page.video()

  await context.close()

  if (video) renameSync(await video.path(), `${ASSETS}${name}.webm`)

  return camera.rollingAt
}

const requested = process.argv.slice(2)

const names = requested.length > 0 ? requested : Object.keys(SHOTS)

const unknown = names.filter(name => !isShotName(name))

if (unknown.length > 0) throw new Error(`Unknown shots: ${unknown.join(', ')}. Shots: ${Object.keys(SHOTS).join(', ')}`)

const browser = await chromium.launch({ args: ['--force-color-profile=srgb'] })

const rollingAt: Record<string, number> = {}

mkdirSync(ASSETS, { recursive: true })

await inSequence(names.filter(isShotName), async name => {
  rollingAt[name] = await record(browser, name, SHOTS[name])
})

await browser.close()

writeFileSync(`${ASSETS}rolling-at.json`, `${JSON.stringify(rollingAt, null, 2)}\n`)
