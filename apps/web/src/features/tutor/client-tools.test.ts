import { isClientToolResult, type ClientToolCall } from '@gravitum/contracts/tutor'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { activateLabsStore } from '#/features/labs/api.ts'
import { createLabsStore } from '#/features/labs/store.ts'
import { createClientTools } from '#/features/tutor/client-tools.ts'

const SET_LAB = { id: 'call-1', name: 'set_lab', input: { labId: 'mutual-pull', params: { ratio: 5 } } } as const

let deactivate = () => {}

afterEach(() => {
  deactivate()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('client tools', () => {
  it('GIVEN another page, WHEN the tutor sets a lab, THEN it opens the book and sets the lab once it loads', async () => {
    const store = createLabsStore()

    const openBook = vi.fn<() => void>(() => {
      deactivate = activateLabsStore(store)
    })

    const runTools = createClientTools({ openOrbit: vi.fn<() => void>(), openBook })

    const [result] = await runTools([SET_LAB])

    expect(openBook).toHaveBeenCalledOnce()
    expect(result).toMatchObject({ toolUseId: 'call-1', isError: false })
    expect(store.read('mutual-pull')).toEqual({ ratio: 5 })
  })

  it('GIVEN the book never loads, WHEN the tutor sets a lab, THEN the tool reports it is not on this page', async () => {
    vi.useFakeTimers()
    const runTools = createClientTools({ openOrbit: vi.fn<() => void>(), openBook: vi.fn<() => void>() })

    const pending = runTools([SET_LAB])
    await vi.runAllTimersAsync()
    const [result] = await pending

    expect(result).toMatchObject({ isError: true, content: JSON.stringify({ error: 'not_on_this_page' }) })
  })

  it('GIVEN another page, WHEN the tutor opens an orbit, THEN it does not open the book', async () => {
    const openBook = vi.fn<() => void>()
    const openOrbit = vi.fn<() => void>()
    const runTools = createClientTools({ openOrbit, openBook })

    await runTools([{ id: 'call-2', name: 'open_orbit', input: { slug: 'figure-eight' } }])

    expect(openOrbit).toHaveBeenCalledWith('figure-eight')
    expect(openBook).not.toHaveBeenCalled()
  })
})

describe('client tool results', () => {
  const navigation = { openOrbit: vi.fn<() => void>(), openBook: vi.fn<() => void>() }

  const labCalls: readonly ClientToolCall[] = [
    { id: 'a', name: 'set_lab', input: { labId: 'mutual-pull', params: { ratio: 9 } } },
    { id: 'b', name: 'run_experiment', input: { labId: 'mutual-pull' } },
    { id: 'c', name: 'set_lab', input: { labId: 'force-lab', params: { scenario: 'moon', firstFactor: 2 } } },
    { id: 'd', name: 'run_experiment', input: { labId: 'force-lab' } },
    { id: 'e', name: 'set_lab', input: { labId: 'cannon-lab', params: { speed: 7 } } },
    { id: 'f', name: 'run_experiment', input: { labId: 'cannon-lab' } },
    { id: 'g', name: 'set_lab', input: { labId: 'weight-elsewhere', params: { mass: 80 } } },
    { id: 'h', name: 'run_experiment', input: { labId: 'weight-elsewhere' } },
    { id: 'i', name: 'set_lab', input: { labId: 'energy-lab', params: { speed: 12 } } },
    { id: 'j', name: 'run_experiment', input: { labId: 'energy-lab' } },
  ]

  async function nonConforming(calls: readonly ClientToolCall[]) {
    const results = await createClientTools(navigation)(calls)

    return calls.flatMap((call, index) => {
      const result = results[index]
      const content = result?.type === 'tool_result' ? result.content : ''

      return isClientToolResult(call, content) ? [] : [{ call: call.name, content }]
    })
  }

  it('GIVEN every lab, WHEN the tutor sets it and runs its experiment, THEN each result matches the shared result schema', async () => {
    deactivate = activateLabsStore(createLabsStore())

    expect(await nonConforming(labCalls)).toEqual([])
  })

  it.each([3.6, 6, 7.9, 9, 11.2, 12])(
    'GIVEN a cannon speed of %s, WHEN the experiment runs, THEN the result matches the shared result schema',
    async speed => {
      const store = createLabsStore()
      deactivate = activateLabsStore(store)
      store.dispatch('cannon-lab', { type: 'set', params: { speed } })

      const unexpected = await nonConforming([{ id: 'x', name: 'run_experiment', input: { labId: 'cannon-lab' } }])

      expect(unexpected).toEqual([])
    },
  )

  it('GIVEN no labs page, WHEN the tutor acts on a lab, THEN the not-on-this-page error matches the shared result schema', async () => {
    vi.useFakeTimers()

    const calls: ClientToolCall[] = [
      { id: 'x', name: 'set_lab', input: { labId: 'cannon-lab', params: { speed: 7 } } },
      { id: 'y', name: 'run_experiment', input: { labId: 'cannon-lab' } },
      { id: 'z', name: 'go_to_chapter', input: { chapterId: 'chapter-2' } },
      { id: 'w', name: 'highlight', input: { target: 'lab:force-lab' } },
    ]

    const pending = nonConforming(calls)

    await vi.runAllTimersAsync()

    expect(await pending).toEqual([])
  })

  it('GIVEN the page elements, WHEN the tutor navigates, THEN the navigation results match the shared result schema', async () => {
    deactivate = activateLabsStore(createLabsStore())
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    Element.prototype.scrollIntoView = vi.fn<() => void>()
    document.body.innerHTML =
      '<div data-tutor-target="chapter:chapter-2"></div><div data-tutor-target="lab:force-lab"></div>'

    const calls: ClientToolCall[] = [
      { id: 'a', name: 'go_to_chapter', input: { chapterId: 'chapter-2' } },
      { id: 'b', name: 'highlight', input: { target: 'lab:force-lab' } },
      { id: 'c', name: 'open_orbit', input: { slug: 'figure-eight' } },
      { id: 'd', name: 'present_quiz', input: { items: [{ type: 'explain', prompt: 'Explica', concept: 'mass' }] } },
    ]

    expect(await nonConforming(calls)).toEqual([])
  })
})
