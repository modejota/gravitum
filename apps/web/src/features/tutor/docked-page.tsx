'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'

const ANCHOR_SELECTOR = 'main :is(h1, h2, h3, h4, p, li, figure, canvas)'

const SETTLE_MS = 400

function firstVisibleBlock() {
  return Array.from(document.querySelectorAll(ANCHOR_SELECTOR)).find(block => block.getBoundingClientRect().bottom > 0)
}

function holdInPlace(block: Element) {
  const top = block.getBoundingClientRect().top
  const root = document.documentElement
  const end = performance.now() + SETTLE_MS

  let expected = window.scrollY

  root.style.overflowAnchor = 'none'

  const correct = () => {
    const someoneElseScrolled = Math.abs(window.scrollY - expected) > 1

    if (someoneElseScrolled || performance.now() >= end) {
      root.style.removeProperty('overflow-anchor')

      return
    }

    window.scrollBy(0, block.getBoundingClientRect().top - top)
    expected = window.scrollY
    requestAnimationFrame(correct)
  }

  requestAnimationFrame(correct)
}

export function DockedPage({ open, children }: { open: boolean; children: ReactNode }) {
  const wasOpen = useRef(open)

  useLayoutEffect(() => {
    if (wasOpen.current === open) return

    wasOpen.current = open

    if (!window.matchMedia('(min-width: 80rem)').matches) return

    const block = firstVisibleBlock()

    if (block) holdInPlace(block)
  }, [open])

  return (
    <div
      data-tutor-open={open}
      className="flex flex-1 flex-col pb-16 transition-[padding] duration-300 ease-out-expo sm:pb-0 xl:pb-0 xl:data-[tutor-open=true]:pr-(--tutor-panel-width)"
    >
      {children}
    </div>
  )
}
