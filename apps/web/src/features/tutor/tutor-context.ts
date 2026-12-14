import { createContext, use, useSyncExternalStore } from 'react'

import type { TutorSession } from '#/features/tutor/tutor-session.ts'

export type TutorPanelControls = {
  readonly session: TutorSession
  readonly open: boolean
  readonly show: () => void
  readonly hide: () => void
  readonly ask: (question: string) => void
  readonly practice: string | undefined
  readonly practise: (quizKey: string, question: string) => void
}

export const TutorContext = createContext<TutorPanelControls | null>(null)

export function useTutorControls() {
  const controls = use(TutorContext)

  if (!controls) throw new Error('useTutorControls needs a TutorProvider')

  return controls
}

export function useTutor() {
  const controls = useTutorControls()

  const snapshot = useSyncExternalStore(
    controls.session.subscribe,
    controls.session.snapshot,
    controls.session.serverSnapshot,
  )

  return { ...controls, snapshot }
}
