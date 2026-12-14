'use client'

import type { ReactNode } from 'react'

import { ASK_BUTTON_CLASS } from '#/features/tutor/button-styles.ts'
import { useTutorControls } from '#/features/tutor/tutor-context.ts'

type PracticeButtonProps = { quizKey: string; question: string; children: ReactNode }

export function PracticeButton({ quizKey, question, children }: PracticeButtonProps) {
  const { practise } = useTutorControls()

  return (
    <button type="button" onClick={() => practise(quizKey, question)} className={ASK_BUTTON_CLASS}>
      {children}
    </button>
  )
}
