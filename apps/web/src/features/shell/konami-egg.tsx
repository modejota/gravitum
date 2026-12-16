'use client'

import { Button } from '@gravitum/ui/components/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@gravitum/ui/components/dialog'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { isKonami, recordKey } from '#/features/shell/konami.ts'

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]') !== null
}

const CLOSE_BUTTON = <Button variant="outline" size="lg" />

export function KonamiEgg() {
  const t = useTranslations('shell.easterEgg')
  const [open, setOpen] = useState(false)
  const history = useRef<readonly string[]>([])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return

      history.current = recordKey(history.current, event.key)

      if (!isKonami(history.current)) return

      history.current = []
      setOpen(true)
    }

    window.addEventListener('keydown', onKeyDown)

    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="items-center text-center">
        <svg aria-hidden viewBox="-60 -60 120 120" className="size-40">
          <circle r="46" fill="none" stroke="var(--ink)" strokeOpacity="0.25" strokeDasharray="2 4" />
          <circle r="26" fill="none" stroke="var(--ink)" strokeOpacity="0.25" strokeDasharray="2 4" />
          <circle r="9" fill="var(--rubric)" />
          <g className="egg-orbit egg-orbit-inner">
            <circle cx="26" r="4.5" fill="var(--body-first)" />
          </g>
          <g className="egg-orbit egg-orbit-outer">
            <circle cx="46" r="6" fill="var(--body-second)" />
          </g>
        </svg>
        <DialogTitle className="font-heading text-2xl tracking-[0.12em] uppercase">{t('title')}</DialogTitle>
        <DialogDescription className="text-lg">{t('body')}</DialogDescription>
        <DialogClose render={CLOSE_BUTTON}>{t('close')}</DialogClose>
      </DialogContent>
    </Dialog>
  )
}
