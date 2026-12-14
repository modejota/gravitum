'use client'

import { DEFAULT_LOCALE, LocaleSchema } from '@gravitum/contracts/locale'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { createClientTools } from '#/features/tutor/client-tools.ts'
import { openConversationHistory } from '#/features/tutor/conversation-history.ts'
import { DockedPage } from '#/features/tutor/docked-page.tsx'
import { currentPageContext } from '#/features/tutor/page-context.ts'
import { fetchStatus, streamTurn } from '#/features/tutor/turn-stream.ts'
import { TutorContext } from '#/features/tutor/tutor-context.ts'
import { TutorLauncher } from '#/features/tutor/tutor-launcher.tsx'
import { TutorPanel } from '#/features/tutor/tutor-panel.tsx'
import { TutorSession } from '#/features/tutor/tutor-session.ts'
import { useRouter } from '#/i18n/navigation.ts'
import { pathnameWithoutLocale } from '#/i18n/pathname.ts'
import { APP_ROUTES } from '#/i18n/routes.ts'
import { browserStorage } from '#/lib/safe-storage.ts'

export function TutorProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const launcherRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [practice, setPractice] = useState<string>()

  const [session] = useState(
    () =>
      new TutorSession({
        streamTurn,
        runTools: createClientTools({
          openOrbit: slug => router.push(`${APP_ROUTES.orbits}/${slug}`),
          openBook: () => router.push(APP_ROUTES.gravity),
        }),
        pageContext: () => currentPageContext(pathnameWithoutLocale(window.location.pathname)),
        locale: () => {
          const parsed = LocaleSchema.safeParse(document.documentElement.lang)

          return parsed.success ? parsed.data : DEFAULT_LOCALE
        },
        fetchStatus,
        storage: browserStorage('session'),
        history: openConversationHistory(),
      }),
  )

  const [controls] = useState(() => {
    const show = () => {
      session.restore()
      setOpen(true)
    }

    return {
      session,
      show,
      ask: (question: string) => {
        show()

        if (session.snapshot().ai !== 'off') void session.ask(question)
      },
      practise: (quizKey: string, question: string) => {
        show()

        if (session.snapshot().ai === 'off') setPractice(quizKey)
        else void session.ask(question)
      },
      openOfflineQuiz: (quizKey: string) => {
        show()
        setPractice(quizKey)
      },
      hide: () => {
        setOpen(false)
        requestAnimationFrame(() => launcherRef.current?.focus())
      },
    }
  })

  const value = useMemo(() => ({ ...controls, open, practice }), [controls, open, practice])

  useEffect(() => {
    void session.refreshStatus()
  }, [session])

  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (!event.altKey || event.key.toLowerCase() !== 't') return

      event.preventDefault()
      setOpen(wasOpen => {
        if (!wasOpen) session.restore()

        return !wasOpen
      })
    }

    window.addEventListener('keydown', toggle)

    return () => window.removeEventListener('keydown', toggle)
  }, [session])

  return (
    <TutorContext value={value}>
      <DockedPage open={open}>{children}</DockedPage>
      <TutorLauncher ref={launcherRef} />
      {open && <TutorPanel />}
    </TutorContext>
  )
}
