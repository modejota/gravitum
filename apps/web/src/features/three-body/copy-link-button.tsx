'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { LinkIcon } from '#/lib/player-icons.tsx'

export function CopyLinkButton() {
  const t = useTranslations('threeBody.copyLink')
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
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
