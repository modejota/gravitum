'use client'

import type { ReactNode } from 'react'

import { useTutorControls } from '#/features/tutor/tutor-context.ts'

const ASK_BUTTON_CLASS =
  'inline-flex min-h-10 items-center gap-2 self-start border border-ink/40 px-4 text-base hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper'

type AskTutorButtonProps = { question: string; children: ReactNode }

export function AskTutorButton({ question, children }: AskTutorButtonProps) {
  const { ask } = useTutorControls()

  return (
    <button type="button" onClick={() => ask(question)} className={ASK_BUTTON_CLASS}>
      {children}
    </button>
  )
}

type PracticeButtonProps = { quizKey: string; question: string; children: ReactNode }

export function PracticeButton({ quizKey, question, children }: PracticeButtonProps) {
  const { practise } = useTutorControls()

  return (
    <button type="button" onClick={() => practise(quizKey, question)} className={ASK_BUTTON_CLASS}>
      {children}
    </button>
  )
}
