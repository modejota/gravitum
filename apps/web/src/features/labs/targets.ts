import type { LabId } from '#/features/labs/registry.ts'

export type TutorTarget = `lab:${LabId}` | `chapter:${string}`

export function labTarget(labId: LabId): TutorTarget {
  return `lab:${labId}`
}

export function chapterTarget(chapterId: string): TutorTarget {
  return `chapter:${chapterId}`
}
