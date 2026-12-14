'use client'

import { useEffect, useState, type RefObject } from 'react'

type ContentVisibilityEvent = Event & { readonly skipped?: boolean }

export function useElementActive(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(true)

  useEffect(() => {
    const element = ref.current

    if (!element) return undefined

    let visible = true
    let skipped = false
    let pageVisible = !document.hidden

    const sync = () => setActive(visible && !skipped && pageVisible)

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true
        sync()
      },
      { rootMargin: '200px' },
    )

    const onVisibility = () => {
      pageVisible = !document.hidden
      sync()
    }

    const onContentVisibility = (event: ContentVisibilityEvent) => {
      skipped = Boolean(event.skipped)
      sync()
    }

    observer.observe(element)
    document.addEventListener('visibilitychange', onVisibility)
    element.addEventListener('contentvisibilityautostatechange', onContentVisibility)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      element.removeEventListener('contentvisibilityautostatechange', onContentVisibility)
    }
  }, [ref])

  return active
}
