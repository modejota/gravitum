const SETTLE_MS = 400

let releaseCurrent: (() => void) | undefined

export function releasePageHold() {
  releaseCurrent?.()
}

export function holdPageInPlace(block: Element) {
  releasePageHold()

  const top = block.getBoundingClientRect().top
  const root = document.documentElement
  const end = performance.now() + SETTLE_MS

  let expected = window.scrollY
  let frame = 0

  const release = () => {
    cancelAnimationFrame(frame)
    root.style.removeProperty('overflow-anchor')

    if (releaseCurrent === release) releaseCurrent = undefined
  }

  const correct = () => {
    const someoneElseScrolled = Math.abs(window.scrollY - expected) > 1

    if (someoneElseScrolled || performance.now() >= end) {
      release()

      return
    }

    window.scrollBy(0, block.getBoundingClientRect().top - top)
    expected = window.scrollY
    frame = requestAnimationFrame(correct)
  }

  root.style.overflowAnchor = 'none'
  releaseCurrent = release
  frame = requestAnimationFrame(correct)
}
