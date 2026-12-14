'use client'

import type { ReactNode } from 'react'

import { ASK_BUTTON_CLASS } from '#/features/tutor/button-styles.ts'
import { useTutorControls } from '#/features/tutor/tutor-context.ts'

type AskTutorButtonProps = { question: string; children: ReactNode }

export function AskTutorButton({ question, children }: AskTutorButtonProps) {
  const { ask } = useTutorControls()

  return (
    <button type="button" onClick={() => ask(question)} className={ASK_BUTTON_CLASS}>
      {children}
    </button>
  )
}
