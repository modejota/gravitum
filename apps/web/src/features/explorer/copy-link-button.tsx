'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

function LinkIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4">
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" strokeLinecap="round" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" strokeLinecap="round" />
    </svg>
  )
}

export function CopyLinkButton() {
  const t = useTranslations('threeBody.copyLink')
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => void copyLink()}
        className="inline-flex min-h-11 items-center gap-2.5 border border-ink px-5 text-lg hover:bg-ink hover:text-paper"
      >
        <LinkIcon />
        {t('copy')}
      </button>
      <span aria-live="polite" className="text-base text-muted-foreground italic">
        {copied ? t('copied') : ''}
      </span>
    </div>
  )
}
