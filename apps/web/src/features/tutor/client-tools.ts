import type { ClientToolCall, SetLabInput } from '@gravitum/contracts/tutor'
import type { OrbitSlug } from '@gravitum/physics/orbits'

import { dispatchLabAction, isLabsPageActive, labsPageReady, measureLab, readLabState } from '#/features/labs/api.ts'
import type { LabId } from '#/features/labs/registry.ts'
import { labTarget, type TutorTarget } from '#/features/labs/targets.ts'
import type { ToolResultPart } from '#/features/tutor/tutor-session.ts'

type Outcome = { readonly result: unknown; readonly isError: boolean }

type Navigation = {
  readonly openOrbit: (slug: OrbitSlug) => void
  readonly openBook: () => void
}

const BOOK_LOAD_TIMEOUT_MS = 5000

const NOT_ON_THIS_PAGE: Outcome = { result: { error: 'not_on_this_page' }, isError: true }

const HIGHLIGHT = 'tutor-highlight'

const AIM_RETRIES = 3

function done(result: unknown): Outcome {
  return { result, isError: false }
}

function scrollTo(element: HTMLElement, behavior: ScrollBehavior, retries: number) {
  element.scrollIntoView({ behavior, block: 'center' })

  if (retries === 0) return

  window.addEventListener(
    'scrollend',
    () => {
      const { top, bottom } = element.getBoundingClientRect()

      if (bottom <= 0 || top >= window.innerHeight) scrollTo(element, behavior, retries - 1)
    },
    { once: true },
  )
}

function reveal(target: TutorTarget) {
  const element = document.querySelector<HTMLElement>(`[data-tutor-target="${target}"]`)

  if (!element) return false

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  scrollTo(element, reducedMotion ? 'auto' : 'smooth', AIM_RETRIES)
  element.classList.remove(HIGHLIGHT)
  requestAnimationFrame(() => element.classList.add(HIGHLIGHT))

  return true
}

function setLab(input: SetLabInput) {
  switch (input.labId) {
    case 'mutual-pull':
      dispatchLabAction(input.labId, { type: 'set', params: input.params })
      break
    case 'force-lab':
      dispatchLabAction(input.labId, { type: 'set', params: input.params })
      break
    case 'cannon-lab':
      dispatchLabAction(input.labId, { type: 'set', params: input.params })
      break
    case 'weight-elsewhere':
      dispatchLabAction(input.labId, { type: 'set', params: { ...input.params } })
      break
  }

  return readLabState(input.labId)
}

function runExperiment(labId: LabId) {
  if (labId === 'weight-elsewhere') dispatchLabAction(labId, { type: 'drop' })

  return measureLab(labId)
}

function onLabsPage(labId: LabId, act: () => unknown): Outcome {
  if (!isLabsPageActive()) return NOT_ON_THIS_PAGE

  const result = act()

  reveal(labTarget(labId))

  return done(result)
}

const BOOK_TOOLS = new Set<ClientToolCall['name']>(['go_to_chapter', 'highlight', 'set_lab', 'run_experiment'])

function run(call: ClientToolCall, navigation: Navigation): Outcome {
  if (call.name === 'go_to_chapter') {
    return reveal(`chapter:${call.input.chapterId}`) ? done({ shown: call.input.chapterId }) : NOT_ON_THIS_PAGE
  }

  if (call.name === 'highlight')
    return reveal(call.input.target) ? done({ shown: call.input.target }) : NOT_ON_THIS_PAGE

  if (call.name === 'set_lab') return onLabsPage(call.input.labId, () => setLab(call.input))

  if (call.name === 'run_experiment') return onLabsPage(call.input.labId, () => runExperiment(call.input.labId))

  if (call.name === 'open_orbit') {
    navigation.openOrbit(call.input.slug)

    return done({ opened: call.input.slug })
  }

  return done({ shown: call.input.items.length })
}

async function openBookFor(calls: readonly ClientToolCall[], navigation: Navigation) {
  if (isLabsPageActive() || !calls.some(call => BOOK_TOOLS.has(call.name))) return

  navigation.openBook()
  await labsPageReady(BOOK_LOAD_TIMEOUT_MS)
}

export function createClientTools(navigation: Navigation) {
  return async function runTools(calls: readonly ClientToolCall[]): Promise<ToolResultPart[]> {
    await openBookFor(calls, navigation)

    return calls.map(call => {
      const { result, isError } = run(call, navigation)

      return { type: 'tool_result', toolUseId: call.id, content: JSON.stringify(result), isError }
    })
  }
}

export function tryInLab(input: SetLabInput) {
  return !onLabsPage(input.labId, () => {
    setLab(input)

    return runExperiment(input.labId)
  }).isError
}
