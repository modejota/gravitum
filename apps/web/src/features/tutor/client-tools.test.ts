import { afterEach, describe, expect, it, vi } from 'vitest'

import { activateLabsStore } from '#/features/labs/api.ts'
import { createLabsStore } from '#/features/labs/store.ts'
import { createClientTools } from '#/features/tutor/client-tools.ts'

const SET_LAB = { id: 'call-1', name: 'set_lab', input: { labId: 'mutual-pull', params: { ratio: 5 } } } as const

let deactivate = () => {}

afterEach(() => {
  deactivate()
  vi.useRealTimers()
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
