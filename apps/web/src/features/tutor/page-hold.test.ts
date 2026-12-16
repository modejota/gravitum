import { afterEach, describe, expect, it, vi } from 'vitest'

import { holdPageInPlace, releasePageHold } from '#/features/tutor/page-hold.ts'

function framesByHand() {
  const pending: FrameRequestCallback[] = []

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => pending.push(callback))
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
    pending[id - 1] = () => undefined
  })

  return () => pending.at(-1)?.(performance.now())
}

function blockThatShifts() {
  const block = document.createElement('p')
  let top = 100

  vi.spyOn(block, 'getBoundingClientRect').mockImplementation(() => DOMRect.fromRect({ y: top, height: 20 }))

  return { block, shift: (by: number) => (top += by) }
}

describe('holding the page while the tutor panel opens', () => {
  afterEach(() => {
    releasePageHold()
    vi.restoreAllMocks()
  })

  it('GIVEN a held page whose layout shifts, WHEN a frame runs, THEN it scrolls the block back to where it was', () => {
    const nextFrame = framesByHand()
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined)
    const { block, shift } = blockThatShifts()

    holdPageInPlace(block)
    shift(30)
    nextFrame()

    expect(scrollBy).toHaveBeenCalledWith(0, 30)
  })

  it('GIVEN a held page, WHEN the hold is released before the next frame, THEN it never scrolls again', () => {
    const nextFrame = framesByHand()
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined)
    const { block, shift } = blockThatShifts()

    holdPageInPlace(block)
    releasePageHold()
    shift(30)
    nextFrame()

    expect(scrollBy).not.toHaveBeenCalled()
    expect(document.documentElement.style.overflowAnchor).toBe('')
  })
})
