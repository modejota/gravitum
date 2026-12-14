import { CONCEPT_IDS, MASTERED_AT, type ConceptId, type LearnerProfile } from '@gravitum/contracts/tutor'

export const REVIEW_BELOW = 0.4

export type NextStep = {
  readonly action: 'review' | 'advance' | 'deepen'
  readonly concept: ConceptId
}

function needsReview(profile: LearnerProfile, concept: ConceptId, mastery: number) {
  return mastery < REVIEW_BELOW || (profile.misconceptions[concept]?.length ?? 0) > 0
}

function weakestConcept(profile: LearnerProfile): ConceptId {
  return CONCEPT_IDS.reduce((weakest, concept) =>
    (profile.mastery[concept] ?? 0) < (profile.mastery[weakest] ?? 0) ? concept : weakest,
  )
}

export function nextStep(profile: LearnerProfile): NextStep {
  for (const concept of CONCEPT_IDS) {
    const mastery = profile.mastery[concept]

    if (mastery === undefined) return { action: 'advance', concept }

    if (needsReview(profile, concept, mastery)) return { action: 'review', concept }

    if (mastery < MASTERED_AT) return { action: 'deepen', concept }
  }

  return { action: 'deepen', concept: weakestConcept(profile) }
}
